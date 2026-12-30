const { PluginSettingTab, Platform, Notice } = require("obsidian");
const { button, dialog, t, field, picker, language } = require("./ui");
const { inspect, gh, validRepo, client } = require("./api");
const { key, identity } = require("./sync");
const { mountImport } = require("./import");
function account(p) {
  dialog(p, "GitHub", async (el, m) => {
    const d = p.data;
    const info = el.createEl("p", {
      text: d.repo
        ? d.user + " · " + d.repo + " / " + (d.branch || "default")
        : t("Select a GitHub account.", "Choisissez un compte GitHub."),
    });
    const controls = el.createDiv("ig-row"),
      panel = el.createDiv();
    async function connect(mode, secret) {
      const api = client(p.app, mode, secret);
      const { login } = await api("user");
      panel.empty();
      info.setText("@" + login);
      const repo = field(
        panel,
        t("Owner/repository", "Propriétaire/dépôt"),
        login === d.user ? d.repo : "",
      );
      const repos = await api("user/repos?per_page=100&sort=pushed");
      picker(
        panel,
        [
          ["", t("Choose repository", "Choisir un dépôt")],
          ...repos
            .filter((r) => r.permissions?.push && !r.archived)
            .map((r) => [r.full_name, r.full_name]),
        ],
        "",
        (v) => (repo.value = v),
      );
      const branches = panel.createDiv();
      async function load() {
        const name = repo.value.trim();
        if (!validRepo(name)) throw Error("owner/repo");
        const r = await api("repos/" + name);
        if (!r.permissions?.push || r.archived)
          throw Error(t("Write access required", "Accès en écriture requis"));
        branches.empty();
        const list = await api("repos/" + name + "/branches?per_page=100");
        const branch = field(
          branches,
          t("Branch", "Branche"),
          d.repo === name && d.branch ? d.branch : r.default_branch,
        );
        picker(
          branches,
          list.map((b) => [b.name, b.name]),
          branch.value,
          (v) => (branch.value = v),
        );
        const use = async () => {
          const chosen = list.length ? branch.value.trim() : "";
          await inspect(api, r.full_name, login, chosen);
          if (secret)
            p.app.secretStorage.setSecret("ink-garden-github", secret);
          d.destinations ??= [];
          for (const [repo, branch, user] of [
            [d.repo, d.branch, d.user],
            [r.full_name, chosen, login],
          ]) {
            if (
              repo &&
              user === login &&
              !d.destinations.some(
                (x) =>
                  x.repo === repo && x.branch === branch && x.user === user,
              )
            )
              d.destinations.push({ repo, branch, user });
          }
          Object.assign(d, {
            repo: r.full_name,
            user: login,
            auth: mode,
            branch: chosen,
            receive: false,
            statsExport: false,
            interval: 0,
          });
          p.changes = null;
          p.dirty.clear();
          await p.save();
          p.refresh();
          m.close();
        };
        button(branches, t("Use branch", "Utiliser cette branche"), use, true);
        if (list.length)
          button(
            branches,
            t(
              "Create branch from default",
              "Créer une branche depuis la branche par défaut",
            ),
            async () => {
              const base = await inspect(
                api,
                r.full_name,
                login,
                r.default_branch,
              );
              const next = branch.value.trim();
              if (!/^[a-zA-Z0-9][a-zA-Z0-9_.\/-]*$/.test(next))
                throw Error("Invalid branch");
              await api("repos/" + name + "/git/refs", {
                ref: "refs/heads/" + next,
                sha: base.head,
              });
              await load();
              branches.querySelector("input").value = next;
            },
          );
      }
      button(panel, t("Load branches", "Charger les branches"), load);
      const name = field(
        panel,
        t("New private repository", "Nouveau dépôt privé"),
        "",
      );
      button(
        panel,
        t("Create private repository", "Créer un dépôt privé"),
        async () => {
          if (!validRepo(login + "/" + name.value)) throw Error("Invalid name");
          const r = await api("user/repos", {
            name: name.value,
            private: true,
            auto_init: true,
          });
          repo.value = r.full_name;
          await load();
        },
      );
      if (repo.value) await load();
    }
    if (Platform.isDesktopApp) {
      button(controls, t("Use GitHub CLI", "Utiliser GitHub CLI"), () =>
        connect("cli"),
      );
      button(
        controls,
        t("Sign in via browser", "Connexion par navigateur"),
        async () => {
          await gh(
            [
              "auth",
              "login",
              "--hostname",
              "github.com",
              "--web",
              "--git-protocol",
              "https",
              "--skip-ssh-key",
            ],
            null,
            (s) => {
              const code = s.match(/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b/);
              if (code) info.setText("github.com/login/device · " + code[0]);
            },
          );
          await connect("cli");
        },
      );
    }
    const token = field(
      el,
      t(
        "GitHub token · Obsidian Secret Storage",
        "Jeton GitHub · stockage secret Obsidian",
      ),
      "",
      "password",
    );
    button(el, t("Use token", "Utiliser le jeton"), () =>
      connect("token", token.value.trim() || undefined),
    );
    if (d.repo)
      button(el, t("Disconnect", "Déconnecter"), async () => {
        Object.assign(d, {
          user: "",
          repo: "",
          interval: 0,
          branch: "",
          receive: false,
          statsExport: false,
        });
        delete d.last;
        if (p.app.secretStorage.getSecret("ink-garden-github"))
          p.app.secretStorage.setSecret("ink-garden-github", "");
        p.changes = null;
        await p.save();
        p.refresh();
        m.close();
      });
  });
}
const titles = () => ({
  calendar: t("Calendar", "Calendrier"),
  goals: t("Goals", "Objectifs"),
  chart: t("Writing trend", "Évolution"),
  hours: t("Writing hours", "Heures d’écriture"),
  vault: t("Markdown vault", "Coffre Markdown"),
  folders: t("Folders", "Dossiers"),
  records: t("Records", "Records"),
  garden: t("Garden", "Jardin"),
  timer: t("Pomodoro", "Pomodoro"),
  github: "GitHub",
});
function settings(p, el) {
  const d = p.data;
  el.empty();
  el.addClass("ig-modal");
  mountImport(p, el.createDiv(), () => settings(p, el));
  const firstDay = el.createEl("label", {
    cls: "ig-field",
    text: t("Week starts on", "Début de semaine"),
  });
  picker(
    firstDay,
    [
      [1, t("Monday", "Lundi")],
      [0, t("Sunday", "Dimanche")],
      [6, t("Saturday", "Samedi")],
    ],
    d.weekStart,
    (v) => {
      d.weekStart = Number(v);
      p.save();
      p.refresh();
    },
  );
  picker(
    el,
    [
      ["en", "English"],
      ["fr", "Français"],
      ["auto", "Auto"],
    ],
    d.lang,
    (v) => {
      d.lang = v;
      language(v);
      p.save();
      p.refresh();
      settings(p, el);
    },
  ).ariaLabel = t("Language", "Langue");
  const change = (e, k, fn) =>
    (e.onchange = () => {
      d[k] = fn(e);
      p.save();
      p.refresh();
    });
  for (const [k, l] of [
    ["goal", t("Daily", "Jour")],
    ["weekGoal", t("Weekly", "Semaine")],
    ["monthGoal", t("Monthly", "Mois")],
  ]) {
    const n = field(el, l, d[k], "number");
    n.min = 1;
    change(n, k, (e) => {
      const value = Math.max(1, Math.floor(+e.value) || 1);
      e.value = String(value);
      return value;
    });
  }
  change(
    field(el, t("Color", "Couleur"), d.color, "color"),
    "color",
    (e) => e.value,
  );
  const th = field(
    el,
    t("Green levels · % of goal", "Intensité · % de l’objectif"),
    d.levels.join(","),
  );
  change(th, "levels", (e) => {
    const a = e.value.split(",").map(Number);
    if (
      a.length === 3 &&
      a.every((n, i) => Number.isFinite(n) && n > (a[i - 1] || 0))
    )
      return a;
    e.value = d.levels.join(",");
    return d.levels;
  });
  el.createEl("h3", { text: t("Layout", "Disposition") });
  const startView = el.createEl("label", {
    cls: "ig-field",
    text: t("Open Ink Garden on", "Vue à l’ouverture"),
  });
  picker(
    startView,
    [["today", t("Today", "Aujourd’hui")], ["dashboard", t("Dashboard", "Tableau de bord")]],
    d.startView === "dashboard" ? "dashboard" : "today",
    (value) => {
      d.startView = value;
      p.save();
    },
  );
  change(
    field(el, t("Show recent notes on Today", "Afficher les notes récentes dans Aujourd’hui"),
      !d.hideRecent, "checkbox"),
    "hideRecent",
    (e) => !e.checked,
  );
  change(
    field(el, t("Open on startup", "Ouvrir au démarrage"), d.home, "checkbox"),
    "home",
    (e) => e.checked,
  );
  picker(
    el,
    [
      ["native", "Obsidian"],
      ["github", "GitHub"],
      ["nord", "Nord"],
      ["cat", "Catppuccin"],
      ["amoled", "AMOLED"],
    ],
    d.theme || "native",
    (v) => {
      d.theme = v;
      p.save();
      p.refresh();
    },
  );
  for (const [i, k] of d.order.entries()) {
    const line = el.createDiv("ig-row");
    const check = field(line, titles()[k], !d.hidden.includes(k), "checkbox");
    check.onchange = () => {
      d.hidden = check.checked
        ? d.hidden.filter((x) => x !== k)
        : [...d.hidden, k];
      p.save();
      p.refresh();
    };
    for (const delta of [-1, 1])
      if (d.order[i + delta])
        button(line, delta === 1 ? "↓" : "↑", () => {
          d.order.splice(i, 1);
          d.order.splice(i + delta, 0, k);
          p.save();
          p.refresh();
          settings(p, el);
        });
  }
  el.createEl("h3", { text: "GitHub" });
  button(el, d.repo || t("Connect", "Connecter"), () => account(p));
  for (const entry of d.destinations || []) {
    if (entry.user !== d.user) continue;
    const row = el.createDiv("ig-row");
    button(row, entry.repo + " / " + (entry.branch || "default"), async () => {
      if (p.busy) throw Error(t("Busy", "Opération en cours"));
      await inspect(p.api(), entry.repo, d.user, entry.branch);
      Object.assign(d, {
        repo: entry.repo,
        branch: entry.branch,
        interval: 0,
        receive: false,
        statsExport: false,
      });
      p.changes = null;
      p.dirty.clear();
      await p.save();
      p.refresh();
      settings(p, el);
    });
    button(row, t("Forget", "Oublier"), () => {
      d.destinations = d.destinations.filter((x) => x !== entry);
      p.save();
      settings(p, el);
    });
  }
  const exclude = field(
    el,
    t(
      "Excluded folders or paths, comma separated",
      "Dossiers ou chemins exclus, séparés par des virgules",
    ),
    d.exclude,
  );
  const attach = field(
    el,
    t("Include media and PDFs", "Inclure médias et PDF"),
    d.attach,
    "checkbox",
  );
  const autoNew = field(
    el,
    t(
      "Include new eligible files automatically",
      "Inclure automatiquement les nouveaux fichiers",
    ),
    d.autoNew,
    "checkbox",
  );
  el.createEl("p", {
    text: t(
      "Backups run while Obsidian is active. Only matching private repositories are allowed. Conflicts are skipped.",
      "Sauvegardes pendant l’utilisation d’Obsidian, uniquement vers le dépôt privé choisi. Conflits ignorés.",
    ),
  });
  const schedule = picker(
    el,
    [
      [0, t("Manual", "Manuel")],
      [15, "15 min"],
      [60, "1 h"],
      [1440, "24 h"],
    ],
    d.interval,
    () => {},
  );
  const statsExport = field(
    el,
    t(
      "Refresh aggregate README and badge in .ink-garden-stats/ on the private backup schedule",
      "Actualiser le README et le badge de statistiques dans .ink-garden-stats/ lors des sauvegardes privées",
    ),
    d.statsExport,
    "checkbox",
  );
  const receive = field(
    el,
    t(
      "Also pull unchanged, closed Markdown notes after a local safety copy",
      "Récupérer aussi les notes Markdown fermées et inchangées après copie de sécurité",
    ),
    d.receive,
    "checkbox",
  );
  button(
    el,
    t("Apply backup settings", "Appliquer la sauvegarde"),
    async () => {
      const interval = Number(schedule.value),
        config = identity(d);
      const target = interval
        ? await inspect(p.api(), d.repo, d.user, d.branch)
        : null;
      if (
        interval &&
        (identity(d) !== config ||
          target.visibility !== "private" ||
          !target.head)
      )
        throw Error(
          t(
            "Choose an initialized private repository.",
            "Choisissez un dépôt privé initialisé.",
          ),
        );
      Object.assign(d, {
        interval,
        exclude: exclude.value.trim(),
        attach: attach.checked,
        autoNew: autoNew.checked,
        pin: target ? key(target) : "",
        next: Date.now() + interval * 60000,
      });
      d.scope = identity(d);
      d.receive = !!interval && receive.checked;
      d.receiveScope = d.receive ? d.scope : null;
      d.statsExport = !!interval && statsExport.checked;
      d.statsScope = d.statsExport ? d.scope : null;
      const saved = await p.save();
      p.refresh();
      if (saved) new Notice(t("Saved", "Enregistré"));
    },
    true,
  );
}
class Settings extends PluginSettingTab {
  constructor(app, p) {
    super(app, p);
    this.p = p;
  }
  display() {
    settings(this.p, this.containerEl);
  }
}
module.exports = { Settings, settings, account, titles };
