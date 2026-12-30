const { locale } = require("./locale");
const { ItemView, setIcon } = require("obsidian");
const {
  day,
  parse,
  periodBounds,
  fmt,
  summarize,
  records,
  shift,
} = require("./core");
const { button, dialog, t, date, picker, field } = require("./ui");
const { account, settings, titles } = require("./settings");
const { scan } = require("./sync");
const {
  renderStats,
  annual,
  vaultPanel,
  previousMonth,
} = require("./insights");
function detail(p, k) {
  dialog(p, date(parse(k)), (el) => {
    const r = p.data.activity[k],
      n = p.data.days[k] || 0;
    el.createEl("strong", { text: fmt(n) + t(" words", " mots") });
    const files = Object.entries(r?.files || {}).sort((a, b) => b[1] - a[1]);
    if (n > files.reduce((s, x) => s + x[1], 0))
      el.createEl("p", {
        text: t(
          "Some earlier words have no note details.",
          "Certaines anciennes données n’ont pas de détail par note.",
        ),
      });
    for (const [path, count] of files) {
      const line = el.createDiv("ig-row");
      button(line, path, async () => {
        const f = p.app.vault.getFileByPath(path);
        if (!f)
          throw Error(t("Note moved or deleted", "Note déplacée ou supprimée"));
        await p.app.workspace.getLeaf("tab").openFile(f);
      });
      line.createSpan({ text: fmt(count) });
      if (p.data.repo)
        button(line, t("History", "Historique"), () => p.history(path));
    }
    for (const s of r?.sessions || []) {
      const time = (x) =>
        new Date(x).toLocaleTimeString(locale(), {
          hour: "2-digit",
          minute: "2-digit",
        });
      el.createEl("p", {
        text:
          time(s.start) +
          " – " +
          time(s.end) +
          " · " +
          fmt(s.words) +
          t(" words", " mots"),
      });
    }
  });
}
function meter(el, label, n, max) {
  const row = el.createDiv("ig-row");
  row.createSpan({ text: label, cls: "ig-desc" });
  row.createSpan({ text: fmt(n) + " / " + fmt(max) });
  const bar = el.createDiv("ig-meter");
  bar.createDiv().style.width = Math.min(100, (n / max) * 100) + "%";
}
class Dashboard extends ItemView {
  constructor(leaf, p, mini = false) {
    super(leaf);
    this.p = p;
    this.mini = mini;
    this.period = mini ? "week" : "month";
    this.mode = p.data.startView === "dashboard" ? "dashboard" : "today";
  }
  getViewType() {
    return this.mini ? "ink-garden-sidebar" : "ink-garden-calendar";
  }
  getDisplayText() {
    return "Ink Garden";
  }
  getIcon() {
    return "sprout";
  }
  async onOpen() {
    this.draw();
  }
  clearOrchard() {
    this.orchardCache = null;
    this.orchardToken = Symbol();
    this.orchardObserver?.disconnect();
    this.orchard?.destroy();
    this.orchard = null;
  }
  async onClose() {
    this.clearOrchard();
    this.updateClock = null;
  }
  draw() {
    if (!this.orchard || this.p.data.hidden.includes("garden"))
      this.clearOrchard();
    this.updateClock = null;
    const p = this.p,
      d = p.data,
      today = shift(new Date(), 0),
      now = day(today),
      root = this.contentEl;
    const old = root.scrollTop;
    root.empty();
    root.addClass("ig-root");
    const box = root.createDiv(this.mini ? "ig-box ig-mini" : "ig-box");
    box.style.setProperty("--ink", d.color);
    box.addClass("ig-theme-" + (d.theme || "native"));
    const head = box.createDiv("ig-row ig-head");
    setIcon(head.createSpan("ig-icon"), "sprout");
    head.createEl("h2", { text: "Ink Garden" });
    if (this.mini) {
      button(head, "↗", () => p.show()).ariaLabel = t("Open Ink Garden", "Ouvrir Ink Garden");
      meter(box, t("Today", "Aujourd’hui"), d.days[now] || 0, d.goal);
      if (!d.hidden.includes("timer")) this.updateClock = require("./today").focusStrip(p, box);
    } else {
      const nav = head.createDiv("ig-switch");
      nav.setAttribute("role", "group");
      nav.setAttribute("aria-label", t("View", "Vue"));
      for (const [mode, label] of [
        ["today", t("Today", "Aujourd’hui")],
        ["dashboard", t("Dashboard", "Tableau de bord")],
      ]) {
        const choice = button(nav, label, () => {
          if (this.mode === mode) return;
          this.mode = mode;
          root.scrollTop = 0;
          this.draw();
          root.querySelector('.ig-switch [aria-pressed="true"]')?.focus({ preventScroll: true });
        });
        choice.setAttribute("aria-pressed", String(this.mode === mode));
      }
      const prefs = button(head, "", () =>
        dialog(p, t("Preferences", "Préférences"), (el) => settings(p, el)),
      );
      setIcon(prefs, "settings");
      prefs.ariaLabel = prefs.title = t("Preferences", "Préférences");
      if (this.mode === "today") {
        require("./today").today(this, box, today, detail);
        root.scrollTop = old;
        return;
      }
      const tools = box.createDiv("ig-row ig-pro");
      const options = [
        ["today", t("Today", "Aujourd’hui")],
        ["week", t("This week", "Cette semaine")],
        ["month", t("This month", "Ce mois-ci")],
        ["3", t("3 months", "3 mois")],
        ["6", t("6 months", "6 mois")],
        ["rolling", t("12 months", "12 mois")],
        ["custom", t("Custom dates", "Dates libres")],
      ];
      for (const y of [
        ...new Set([
          now.slice(0, 4),
          ...Object.keys(d.days).map((k) => k.slice(0, 4)),
        ]),
      ]
        .sort()
        .reverse())
        options.push([y, y]);
      if (this.anchor) options.push(["past", t("Earlier", "Historique")]);
      picker(tools, options, this.anchor ? "past" : this.period, (v) => {
        this.anchor = null;
        this.period = v;
        this.draw();
      }).ariaLabel = t("Date range", "Période");
      button(tools, t("Resume", "Reprendre là où j’en étais"), () =>
        require("./revisit").revisit(p),
      );
      button(tools, t("10-minute tidy", "Ranger en 10 min"), () =>
        require("./revisit").revisit(p, true),
      );
    }
    if (!d.welcome && !this.mini) {
      const intro = box.createDiv("ig-panel");
      intro.createEl("p", {
        text: t(
          "Write in a Markdown note, then select a day to see your notes and sessions. Set goals with ⚙. GitHub backups start in manual mode.",
          "Écrivez dans une note Markdown puis choisissez un jour pour consulter vos notes et séances. Réglez vos objectifs avec ⚙. Sauvegardes manuelles par défaut.",
        ),
      });
      button(intro, t("Got it", "Compris"), () => {
        d.welcome = true;
        p.save();
        this.draw();
      });
    }
    const short = ["month", "week", "today"].includes(this.period);
    let [start, end] =
      this.period === "custom"
        ? [parse(this.from || day(shift(today, -29))), parse(this.to || now)]
        : periodBounds(today, this.period, this.anchor, d.weekStart);
    if (this.period === "custom") {
      const bar = box.createDiv("ig-row");
      const a = field(bar, t("From", "Du"), day(start), "date"),
        b = field(bar, t("To", "Au"), day(end), "date");
      a.max = b.max = now;
      button(bar, t("Apply", "Appliquer"), () => {
        if (
          !a.value ||
          !b.value ||
          a.value > b.value ||
          b.value > now ||
          parse(b.value) > shift(parse(a.value), 3660)
        )
          throw Error(
            t("Choose up to ten years.", "Choisissez dix ans maximum."),
          );
        this.from = a.value;
        this.to = b.value;
        this.draw();
      });
    }
    const s = summarize(d, start, end > today ? today : end),
      rec = records(d.days, today);
    if (short && !this.mini) {
      const bar = box.createDiv("ig-row ig-nav");
      const move = (delta) => {
        const x = shift(delta < 0 ? start : end, delta);
        this.anchor =
          x >= periodBounds(today, this.period, null, d.weekStart)[0]
            ? null
            : x;
        this.draw();
      };
      button(bar, "‹", () => move(-1)).ariaLabel = t("Previous period", "Période précédente");
      bar.createEl("strong", {
        text:
          this.period === "month"
            ? date(start, { month: "long", year: "numeric" })
            : this.period === "today"
              ? date(start)
              : date(start) + " – " + date(end),
      });
      const next = button(bar, "›", () => move(1));
      next.ariaLabel = t("Next period", "Période suivante");
      next.disabled = end >= today;
    }
    if (!this.mini) {
      const stats = box.createDiv("ig-stats");
      for (const [title, value] of [
        [t("Words", "Mots"), s.total],
        [t("Writing days", "Jours actifs"), s.active],
        [t("Sessions", "Séances"), s.sessions],
        [t("Active minutes", "Minutes actives"), Math.round(s.ms / 60000)],
      ]) {
        const c = stats.createDiv();
        c.createEl("strong", { text: fmt(value) });
        c.createSpan({ text: title });
      }
    }
    const panels = box.createDiv("ig-panels");
    for (const id of this.mini
      ? ["calendar", "github"]
      : d.order.filter((x) => !d.hidden.includes(x))) {
      const el = panels.createDiv("ig-panel ig-" + id);
      if (!this.mini) {
        const grip = el.createSpan({ text: "⠿", cls: "ig-grip" });
        grip.title = t("Drag panel", "Déplacer le panneau");
        grip.draggable = true;
        grip.ondragstart = (e) =>
          e.dataTransfer.setData("application/x-ink-panel", id);
        el.ondragover = (e) => {
          if (
            Array.from(e.dataTransfer.types).includes("application/x-ink-panel")
          )
            e.preventDefault();
        };
        el.ondrop = (e) => {
          const from = e.dataTransfer.getData("application/x-ink-panel");
          if (!d.order.includes(from) || from === id) return;
          e.preventDefault();
          const i = d.order.indexOf(id);
          d.order.splice(d.order.indexOf(from), 1);
          d.order.splice(i, 0, from);
          p.save();
          this.draw();
        };
      }
      if (id !== "calendar") el.createEl("h3", { text: titles()[id] });
      if (id === "calendar") {
        const wrap = el.createDiv("ig-scroll"),
          grid = wrap.createDiv(short ? "ig-month" : "ig-grid");
        if (this.period === "today") grid.addClass("ig-single");
        else if (short)
          for (let i = 0; i < 7; i++)
            grid.createSpan({
              text: date(
                shift(start, -((start.getDay() + 7 - d.weekStart) % 7) + i),
                {
                  weekday: "short",
                },
              ),
            });
        const footer = el.createDiv("ig-row"),
          caption = footer.createSpan({
            text: t("Select a day", "Choisir un jour"),
          }),
          legend = footer.createDiv("ig-legend");
        for (let i = 0; i < 5; i++) legend.createDiv("ig-cell ig-" + i);
        let last = -3;
        for (
          let x = start, i = (start.getDay() + 7 - d.weekStart) % 7;
          x <= end;
          x = shift(x, 1), i++
        ) {
          const k = day(x),
            n = d.days[k] || 0,
            col = Math.floor(i / 7) + 1;
          if (
            !short &&
            (x.getDate() === 1 || +x === +start) &&
            col - last >= 4
          ) {
            const month = grid.createSpan({
              text: date(x, { month: "short" }),
            });
            month.style.gridColumn = String(col);
            month.style.gridRow = "1";
            last = col;
          }
          const level = n
            ? 1 + d.levels.filter((v) => n * 100 >= d.goal * v).length
            : 0;
          const cell = grid.createDiv("ig-cell ig-" + level);
          cell.style.gridColumn = String(
            short ? (this.period === "today" ? 1 : (i % 7) + 1) : col,
          );
          if (!short) cell.style.gridRow = String((i % 7) + 2);
          else cell.setText(String(x.getDate()));
          if (x > today) {
            cell.addClass("ig-future");
            continue;
          }
          if (k === now) cell.addClass("ig-today");
          if (short && level >= 3) {
            const rgb = d.color
              .slice(1)
              .match(/../g)
              .map((x) => parseInt(x, 16));
            cell.style.color =
              rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 145
                ? "#101710"
                : "#fff";
          }
          cell.title = date(x) + " · " + fmt(n) + t(" words", " mots");
          cell.setAttribute("role", "button");
          cell.ariaLabel = cell.title;
          cell.tabIndex = 0;
          cell.onfocus = cell.onmouseenter = () => caption.setText(cell.title);
          cell.onclick = () => detail(p, k);
          cell.onkeydown = (e) => {
            if (["Enter", " "].includes(e.key)) {
              e.preventDefault();
              cell.click();
            }
          };
        }
        wrap.scrollLeft = wrap.scrollWidth;
      }
      if (id === "goals") {
        for (const [period, name, max] of [
          ["today", t("Today", "Aujourd’hui"), d.goal],
          ["week", t("This week", "Cette semaine"), d.weekGoal],
          ["month", t("This month", "Ce mois-ci"), d.monthGoal],
        ])
          meter(
            el,
            name,
            summarize(
              d,
              periodBounds(today, period, null, d.weekStart)[0],
              today,
            ).total,
            max,
          );
      }
      if (id === "chart") {
        const chunk = Math.ceil(s.series.length / 48) || 1,
          buckets = [];
        for (let i = 0; i < s.series.length; i += chunk) {
          const rows = s.series.slice(i, i + chunk);
          buckets.push([
            rows[0][0],
            rows.at(-1)[0],
            rows.reduce((z, r) => z + r[1], 0),
          ]);
        }
        const max = Math.max(1, ...buckets.map((x) => x[2]));
        const chart = el.createDiv("ig-bars"),
          caption = el.createDiv({ text: date(start) + " – " + date(end) });
        for (const [a, b, n] of buckets) {
          const bar = chart.createEl("button");
          bar.style.height = Math.max(3, (100 * n) / max) + "%";
          bar.title = a + (a === b ? "" : " → " + b) + " · " + fmt(n);
          bar.ariaLabel = bar.title + t(" words", " mots");
          bar.onfocus = bar.onmouseenter = () => caption.setText(bar.title);
          bar.onclick = () => {
            if (a === b) return detail(p, a);
            this.period = "custom";
            this.from = a;
            this.to = b;
            this.anchor = null;
            this.draw();
          };
        }
        const range =
          this.period === "month"
            ? previousMonth(start, end > today ? today : end)
            : [shift(start, -s.series.length), shift(start, -1)];
        const prev = summarize(d, ...range).total;
        el.createEl("small", {
          text:
            date(range[0]) +
            " – " +
            date(range[1]) +
            " · " +
            fmt(prev) +
            " (" +
            (s.total >= prev ? "+" : "") +
            fmt(s.total - prev) +
            ")",
        });
      }
      if (id === "hours") renderStats(p, el, s);
      if (id === "vault") vaultPanel(p, el);
      if (id === "vault")
        button(el, t("Explore notes", "Explorer les notes"), () =>
          require("./explore").explore(p),
        );
      if (id === "folders") {
        for (const [name, n] of s.folders) meter(el, name, n, s.total);
        if (s.unknown)
          meter(el, t("Unattributed", "Non attribués"), s.unknown, s.total);
        if (!s.total) el.createSpan({ text: "—" });
      }
      if (id === "records") {
        button(
          el,
          t("Year in review", "Bilan annuel") + " · " + start.getFullYear(),
          () => annual(p, start.getFullYear()),
        );
        for (const [l, v] of [
          [t("Current streak", "Série actuelle"), rec.streak],
          [t("Longest streak", "Meilleure série"), rec.longest],
          [rec.best[0] || t("Best day", "Meilleur jour"), fmt(rec.best[1])],
          [rec.month[0] || t("Best month", "Meilleur mois"), fmt(rec.month[1])],
        ]) {
          const row = el.createDiv("ig-row");
          row.createSpan({ text: l, cls: "ig-desc" });
          row.createEl("strong", { text: String(v) });
        }
      }
      if (id === "garden") {
        require("./garden").garden(p, el, this);
      }
      if (id === "timer") this.updateClock = require("./focus").timer(p, el);
      if (id === "github") {
        button(
          el,
          t("Generate README & badge", "Générer le README et le badge"),
          () => require("./report").preview(p),
        );
        const line = el.createDiv("ig-row");
        if (d.repo) {
          line.createSpan({
            text:
              d.repo + " / " + (d.branch || "default") + " · " + p.statusText(),
            cls: "ig-desc",
          });
          button(line, t("Backup Health", "État des sauvegardes"), () => require("./health").backupHealth(p));
          button(line, t("Check", "Vérifier"), () => p.lock(() => scan(p)));
          button(line, t("Pull", "Récupérer"), () => p.review(null, true));
          button(line, t("Timeline", "Chronologie"), () =>
            require("./timeline").timeline(p),
          );
          button(
            line,
            t("Review & push", "Vérifier et envoyer"),
            () => p.review(),
            true,
          );
        }
        button(
          line,
          d.repo ? t("Manage", "Gérer") : t("Connect", "Connecter"),
          () => account(p),
        );
        if (d.last?.repo === d.repo && d.last)
          el.createEl("a", {
            text:
              t("Last push", "Dernier envoi") +
              " · " +
              new Date(d.last.time).toLocaleString(locale()),
            href: d.last.url,
            cls: "external-link",
          });
      }
    }
    root.scrollTop = old;
  }
}
module.exports = Dashboard;
