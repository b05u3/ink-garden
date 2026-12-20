const { day, fmt, periodBounds, summarize, records, parse } = require("./core");
const { button, picker, t } = require("./ui");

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

  const all = plants(d, p.app.vault.getMarkdownFiles()),
    folders = [...new Set(all.map((x) => x.folder))].sort();
  if (!all.length) {
    view.clearOrchard();
    panel.createDiv({
      text: t(
        "Create a note to plant a tree.",
        "Crée une note pour planter un arbre.",
      ),
    });
    return;
  }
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
  const pageItems = rows.slice(page * 16, page * 16 + 16);
  const sceneKey = JSON.stringify([
    now.getMonth(),
    t("en", "fr"),
    ...pageItems.map(({ file, count }) => [file.path, count]),
  ]);
  const cache = view.orchardCache;
  if (
    cache &&
    cache.key === sceneKey &&
    view.orchard &&
    pageItems.every(({ file }, i) => file === cache.files[i])
  ) {
    panel.append(cache.scene, cache.info, cache.list);
    return;
  }
  view.clearOrchard();
  const scene = panel.createDiv("ig-scene");
  const noteLabel = (i) =>
    pageItems[i].file.path +
    " · " +
    fmt(pageItems[i].count) +
    t(" words added", " mots ajoutés");
  function open(i) {
    return p.app.workspace.getLeaf("tab").openFile(pageItems[i].file);
  }
  const canvas = scene.createEl("canvas");
  canvas.ariaLabel = t(
    "3D orchard. Drag to rotate. Note list below.",
    "Verger 3D. Glisse pour tourner. Liste des notes en dessous.",
  );
  const toolbar = scene.createDiv("ig-camera");
  const hint = t(
    "One tree per note. Drag to rotate, click to open.",
    "Un arbre par note. Glisse pour tourner, clique pour ouvrir.",
  );
  const info = panel.createDiv({ cls: "ig-tree-info", text: hint });
  const list = panel.createEl("details", { cls: "ig-trees" });
  list.createEl("summary", {
    text:
      t("Notes in this view", "Notes de cette vue") + " · " + pageItems.length,
  });
  for (const i of pageItems.keys()) {
    const b = button(list, noteLabel(i), () => open(i));
    b.onfocus = b.onmouseenter = () => view.orchard?.select(i);
    b.onblur = b.onmouseleave = () => view.orchard?.select(-1);
  }
  function fallback() {
    scene.hidden = true;
    list.open = true;
    info.setText(
      t(
        "3D unavailable. Open notes below.",
        "3D indisponible. Ouvre les notes ci-dessous.",
      ),
    );
  }
  function focus(i) {
    info.setText(i < 0 ? hint : noteLabel(i));
  }
  const adjust = (icon, label, angle, zoom) => {
    const b = button(toolbar, icon, () => view.orchard?.move(angle, zoom));
    b.ariaLabel = b.title = label;
  };
  adjust("↶", t("Rotate left", "Tourner à gauche"), -0.45, 1);
  adjust("↷", t("Rotate right", "Tourner à droite"), 0.45, 1);
  adjust("−", t("Zoom out", "Dézoomer"), 0, 0.87);
  adjust("+", t("Zoom in", "Zoomer"), 0, 1.15);
  adjust("⌂", t("Reset view", "Recentrer"), 0, 0);
  const token = view.orchardToken;
  view.orchardCache = {
    key: sceneKey,
    files: pageItems.map((x) => x.file),
    scene,
    info,
    list,
  };
  const mount = () => {
    if (token !== view.orchardToken || p.stopped || !canvas.isConnected) return;
    try {
      view.orchard = require("./orchard").mount(canvas, pageItems, view, {
        focus,
        open,
        fallback,
      });
    } catch (e) {
      fallback();
    }
  };
  if (typeof IntersectionObserver === "undefined") {
    fallback();
    return;
  }
  view.orchardObserver = new IntersectionObserver(
    (entries) => {
      if (token !== view.orchardToken) return;
      if (entries.some((entry) => entry.isIntersecting)) {
        view.orchardObserver?.disconnect();
        mount();
      }
    },
    { rootMargin: "150px" },
  );
  view.orchardObserver.observe(scene);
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
    text: "🌱 Ink Garden Free · " + fmt(s.total) + t(" words", " mots"),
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
module.exports = { garden, embed, plants, progress };
