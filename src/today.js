const { day, shift, fmt } = require("./core");
const { t, date, button } = require("./ui");
const { session, formatTime, remaining, toggle, retreat } = require("./focus");

// Only consult known paths from the last seven local days. Do not read notes
// or persist a second history. Timestamps within a day aren't available.
function recent(p, now = new Date()) {
  const found = [], seen = new Set();
  for (let i = 0; i < 7; i++) {
    const when = shift(now, -i);
    const files = p.data.activity[day(when)]?.files || {};
    const candidates = Object.entries(files).sort(([a, x], [b, y]) =>
      Number(b === p.lastWrittenPath) - Number(a === p.lastWrittenPath) ||
      y - x || a.localeCompare(b),
    );
    for (const [path, words] of candidates) {
      if (seen.has(path) || !/\.md$/i.test(path) || words <= 0) continue;
      seen.add(path);
      const file = p.app.vault.getFileByPath(path);
      if (!file || file.path !== path) continue;
      found.push({ path, words, when });
      if (found.length === 3) return found;
    }
  }
  return found;
}

async function resume(p, path = recent(p)[0]?.path) {
  if (!path) throw Error(t("No writing in the last seven days.", "Aucune note récente sur sept jours."));
  const file = p.app.vault.getFileByPath(path);
  if (!file || file.path !== path)
    throw Error(t("Note moved or deleted", "Note déplacée ou supprimée"));
  const workspace = p.app.workspace;
  const open = workspace.getLeavesOfType("markdown").find((l) => l.view.file?.path === path);
  if (open) return workspace.revealLeaf(open);
  await workspace.getLeaf("tab").openFile(file);
}

function focusStrip(p, el) {
  const f = session(p.data);
  const row = el.createDiv("ig-session");
  const info = row.createDiv();
  const heading = info.createEl("strong", {
    text: [t("Focus", "Concentration"), t("Break", "Pause"), t("Long break", "Grande pause")][f.phase],
  });
  const clock = info.createSpan("ig-clock");
  clock.setAttribute("role", "timer");
  const count = info.createDiv("ig-session-count");
  const action = button(row,
    f.end ? t("Pause", "Suspendre") : f.left ? t("Resume", "Reprendre") : t("Start", "Démarrer"),
    () => {
      const view = el.closest(".ig-root");
      toggle(p);
      view?.querySelector(".ig-session .mod-cta")?.focus({ preventScroll: true });
    }, true);
  action.setAttribute("aria-label", action.textContent + " · " + heading.textContent);
  const more = button(row, "···", () => retreat(p));
  more.ariaLabel = more.title = t("Timer options and secret garden", "Minuteur et jardin secret");
  const update = () => {
    const time = formatTime(remaining(f));
    if (clock.textContent !== time) clock.setText(time);
    const text = f.phase
      ? fmt(f.words || 0) + t(" words last session", " mots à la dernière séance")
      : f.end || f.left
        ? fmt(f.words || 0) + t(" words this session", " mots pendant cette séance")
        : fmt(f.flowers[day(new Date())] || 0) + t(" sessions today", " séances aujourd’hui");
    if (count.textContent !== text) count.setText(text);
  };
  update();
  return update;
}

function today(view, box, now, detail) {
  const p = view.p, d = p.data;
  const showGarden = !d.hidden.includes("garden");
  const desk = box.createDiv(showGarden ? "ig-desk" : "ig-desk ig-no-garden");
  const left = desk.createDiv("ig-writing");
  const total = d.days[day(now)] || 0;
  const leftToWrite = Math.max(0, d.goal - total);
  left.createDiv({
    cls: "ig-dateline",
    text: date(now, { weekday: "long", day: "numeric", month: "long" }),
  });
  const headline = left.createEl("h2", { cls: "ig-total", text: fmt(total) });
  headline.createSpan({ text: total === 1 ? t("word", "mot") : t("words", "mots") });
  if (!d.hidden.includes("goals")) {
    const meter = left.createEl("progress", { cls: "ig-progress" });
    meter.max = d.goal;
    meter.value = Math.min(d.goal, total);
    meter.setAttribute("aria-label", t("Daily word goal", "Objectif quotidien"));
    const goal = left.createDiv("ig-goal-line");
    goal.createSpan({ text: leftToWrite
      ? fmt(leftToWrite) + t(" to go", " à écrire")
      : t("Goal reached", "Objectif atteint") });
    goal.createSpan({ text: t("Goal ", "Objectif ") + fmt(d.goal) });
  }
  if (!d.hidden.includes("timer")) view.updateClock = focusStrip(p, left);
  if (!d.hidden.includes("calendar")) {
    const days = left.createDiv("ig-week-strip");
    days.setAttribute("role", "group");
    days.setAttribute("aria-label", t("Last seven days", "Sept derniers jours"));
    for (let i = 6; i >= 0; i--) {
      const dt = shift(now, -i), k = day(dt), n = d.days[k] || 0;
      const b = button(days, date(dt, { weekday: "short" }), () => detail(p, k));
      b.title = b.ariaLabel = date(dt) + " · " + fmt(n) + t(" words", " mots");
      if (!i) b.setAttribute("aria-current", "date");
      const bar = b.createSpan("ig-week-track");
      bar.createSpan().style.height = Math.min(100, n * 100 / d.goal) + "%";
      b.createSpan({ text: String(dt.getDate()) });
    }
  }
  if (!d.hideRecent) {
    const list = left.createDiv("ig-recent");
    list.createEl("h3", { text: t("Recent writing", "Notes récentes") });
    const items = recent(p, now);
    if (!items.length)
      list.createDiv({ text: t("Write in a note to see it here for seven days.",
        "Écris dans une note pour la retrouver ici pendant sept jours.") });
    for (const { path, when, words } of items) {
      const row = button(list, "", () => resume(p, path));
      const title = row.createSpan();
      title.createEl("strong", { text: path.split("/").pop().slice(0, -3) });
      const folder = path.slice(0, path.lastIndexOf("/") + 1);
      title.createSpan({ text: folder.slice(0, -1) || t("Vault root", "Racine du coffre") });
      row.createSpan({ text: "+" + fmt(words) });
      row.title = row.ariaLabel = path + " · " + date(when) + " · +" + fmt(words);
    }
  }
  if (showGarden) {
    const right = desk.createDiv("ig-work-garden");
    require("./garden").garden(p, right, view, true);
  }
}

module.exports = { today, recent, resume, focusStrip };
