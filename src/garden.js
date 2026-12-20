const { day, fmt, periodBounds, summarize, records, parse } = require("./core");
const { button, picker, field, t } = require("./ui");
const { Notice } = require("obsidian");
function progress(d, now = new Date()) {
  const today = d.days[day(now)] || 0;
  const week = summarize(
    d,
    periodBounds(now, "week", null, d.weekStart)[0],
    now,
  ).total;
  const r = records(d.days, now);
  const weeks = new Map();
  let xp = r.sum;
  for (const [k, n] of Object.entries(d.days)) {
    if (k > day(now)) continue;
    if (n >= d.goal) xp += 100;
    const start = day(periodBounds(parse(k), "week", null, d.weekStart)[0]);
    weeks.set(start, (weeks.get(start) || 0) + n);
  }
  for (const total of weeks.values()) if (total >= d.weekGoal) xp += 500;
  return {
    today,
    week,
    xp,
    level: 1 + Math.floor(xp / 1000),
    rare: r.longest >= 7 || r.sum >= 5000,
  };
}
function plants(d, files) {
  const counts = new Map();
  for (const detail of Object.values(d.activity))
    for (const [path, n] of Object.entries(detail.files))
      counts.set(path, (counts.get(path) || 0) + n);
  return files
    .map((f) => ({
      file: f,
      folder: f.parent?.path || "/",
      count: counts.get(f.path) || 0,
    }))
    .sort(
      (a, b) => b.count - a.count || a.file.path.localeCompare(b.file.path),
    );
}
function garden(p, el, view) {
  const d = p.data,
    now = new Date(),
    r = progress(d, now);
  const panel = el.createDiv("ig-forest");
  panel.createEl("strong", {
    text: t("Level ", "Niveau ") + r.level + " · " + fmt(r.xp) + " XP",
  });
  for (const [name, n, max] of [
    [t("Day", "Jour"), r.today, d.goal],
    [t("Week", "Semaine"), r.week, d.weekGoal],
  ])
    panel.createDiv({
      text: (n >= max ? "✓ " : "○ ") + name + " · " + fmt(n) + " / " + fmt(max),
    });
  const season = Math.floor(((now.getMonth() + 1) % 12) / 3);
  const all = plants(d, p.app.vault.getMarkdownFiles()),
    folders = [...new Set(all.map((x) => x.folder))].sort();
  if (!all.length) return;
  const controls = panel.createDiv("ig-row");
  if (!folders.includes(view.plot)) view.plot = "";
  picker(
    controls,
    [
      ["", t("All plots", "Toutes les parcelles")],
      ...folders.map((x) => [x, x]),
    ],
    view.plot || "",
    (v) => {
      view.plot = v;
      view.page = 0;
      view.draw();
    },
  );
  const rows = all.filter((x) => !view.plot || x.folder === view.plot);
  const last = Math.max(0, Math.ceil(rows.length / 16) - 1),
    page = Math.min(view.page || 0, last);
  button(controls, "‹", () => {
    view.page = page - 1;
    view.draw();
  }).disabled = !page;
  controls.createSpan({ text: page + 1 + " / " + (last + 1) });
  button(controls, "›", () => {
    view.page = page + 1;
    view.draw();
  }).disabled = page === last;
  const scene = panel.createDiv("ig-scene ig-season-" + season);
  const info = panel.createDiv({
    text: t(
      "Select a plant to open its note.",
      "Choisis une plante pour ouvrir sa note.",
    ),
  });
  if (r.today > 0) scene.addClass("ig-rain");
  rows.slice(page * 16, page * 16 + 16).forEach(({ file, count }, i) => {
    const x = i % 4,
      y = Math.floor(i / 4);
    const tile = button(
      scene,
      count >= 2000 && r.rare
        ? "🌸"
        : count >= 500
          ? ["🌲", "🌳", "🌴", "🍁"][season]
          : count >= 100
            ? "🌿"
            : "🌱",
      () => p.app.workspace.getLeaf("tab").openFile(file),
    );
    tile.style.left = 50 + (x - y) * 11 + "%";
    tile.style.top = 17 + (x + y) * 10 + "%";
    tile.style.zIndex = String(1 + x + y);
    tile.style.fontSize = 17 + Math.min(16, Math.sqrt(count) / 2) + "px";
    tile.title = file.path + " · " + fmt(count) + t(" words", " mots");
    tile.ariaLabel = tile.title;
    tile.onfocus = tile.onmouseenter = () => info.setText(tile.title);
  });
  const rewards = [
    ["🪨", 1],
    ["🍄", 2],
    ["⛲", 4],
    ["🪴", 6],
    ["🏡", 10],
    ["🦋", 15],
  ]
    .filter(([icon, level]) => r.level >= level || (icon === "🦋" && r.rare))
    .map(([icon]) => icon);
  const decoration = rewards.includes(d.decoration)
    ? d.decoration
    : rewards.at(-1);
  scene.createSpan({ text: decoration, cls: "ig-butterfly" });
  const collection = panel.createDiv("ig-row");
  collection.createSpan({
    text: t("Decorations", "Décorations") + " · " + rewards.length + "/6",
  });
  for (const item of rewards)
    button(
      collection,
      item,
      () => {
        d.decoration = item;
        p.save();
        view.draw();
      },
      decoration === item,
    );
  if (r.today >= d.goal && r.week >= d.weekGoal)
    panel.createEl("small", {
      text: t("🏆 Double harvest", "🏆 Double récolte"),
    });
}
function timer(p, el) {
  const row = el.createDiv("ig-row"),
    clock = row.createEl("strong");
  const update = () => {
    const seconds = Math.ceil(
      Math.max(
        0,
        p.timerEnds ? p.timerEnds - Date.now() : (p.remaining ?? 1500000),
      ) / 1000,
    );
    clock.setText(
      (p.breakTime ? t("Break", "Pause") : t("Focus", "Concentration")) +
        " · " +
        Math.floor(seconds / 60) +
        ":" +
        String(seconds % 60).padStart(2, "0"),
    );
  };
  update();
  const control = button(
    row,
    p.timerEnds ? t("Pause", "Suspendre") : t("Start", "Démarrer"),
    () => {
      if (p.timerEnds) {
        p.remaining = Math.max(0, p.timerEnds - Date.now());
        p.timerEnds = null;
      } else p.timerEnds = Date.now() + (p.remaining ?? 1500000);
      p.refresh();
    },
  );
  button(row, t("Reset", "Réinitialiser"), () => {
    p.timerEnds = null;
    p.breakTime = false;
    p.remaining = 1500000;
    p.refresh();
  });
  return update;
}
function tick(p) {
  if (!p.timerEnds) return;
  if (p.timerEnds <= Date.now()) {
    p.timerEnds = null;
    p.breakTime = !p.breakTime;
    p.remaining = p.breakTime ? 300000 : 1500000;
    new Notice(
      p.breakTime
        ? t(
            "Focus complete. Take five minutes.",
            "Séance terminée. Pause de cinq minutes.",
          )
        : t("Break complete.", "Pause terminée."),
    );
    p.refresh();
  } else
    for (const leaf of p.app.workspace.getLeavesOfType("ink-garden-calendar"))
      leaf.view.updateClock?.();
}
function embed(p, source, el) {
  const key = source.trim(),
    period = ["today", "month", "week"].includes(key) ? key : "week";
  const now = new Date(),
    s = summarize(
      p.data,
      periodBounds(now, period, null, p.data.weekStart)[0],
      now,
    );
  el.createEl("strong", {
    text: "🌱 Ink Garden · " + fmt(s.total) + t(" words", " mots"),
  });
  const line = el.createDiv("ig-row");
  for (const [date, n] of s.series) {
    const dot = line.createDiv("ig-cell");
    dot.style.width = "14px";
    dot.style.backgroundColor = p.data.color;
    dot.style.opacity = String(Math.max(0.12, Math.min(1, n / p.data.goal)));
    dot.title = date + " · " + n;
  }
  button(el, t("Open", "Ouvrir"), () => p.show());
}
module.exports = { garden, timer, tick, embed, plants, progress };
