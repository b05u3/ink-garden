const { day, fmt, periodBounds, summarize, records, parse, shift } = require("./core");
const { button, field, t } = require("./ui");

function progress(d, now = new Date()) {
  const today = d.days[day(now)] || 0;
  const week = summarize(
    d,
    periodBounds(now, "week", null, d.weekStart)[0],
    shift(now, 0),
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
    for (const [path, n] of Object.entries(detail.files || {}))
      counts.set(path, (counts.get(path) || 0) + n);
  const folders = new Map();
  for (const f of files) {
    const path = f.parent?.path || "/";
    if (!folders.has(path)) folders.set(path, { path, notes: [], count: 0, target: folderTarget(d, path) });
    const folder = folders.get(path);
    folder.notes.push(f);
    folder.count += counts.get(f.path) || 0;
  }
  for (const folder of folders.values())
    folder.notes.sort((a, b) => a.path.localeCompare(b.path));
  return [...folders.values()].sort((a, b) =>
    a.path === b.path ? 0 : a.path === "/" ? -1 : b.path === "/" ? 1 :
      a.path.localeCompare(b.path),
  );
}
function folderTarget(d, path) {
  const value = Number(Object.hasOwn(d.folderTargets || {}, path) ? d.folderTargets[path] : 0);
  return Number.isInteger(value) && value > 0 && value <= 10000000 ? value : 0;
}
function setFolderTarget(d, path, value) {
  const targets = new Map(Object.entries(d.folderTargets || {}));
  if (value === "") targets.delete(path);
  else {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 10000000)
      throw Error(t("Enter a whole number from 1 to 10,000,000.", "Saisissez un entier entre 1 et 10 000 000."));
    targets.set(path, n);
  }
  d.folderTargets = Object.fromEntries(targets);
}
function garden(p, el, view, compact = false) {
  const d = p.data,
    now = new Date(),
    r = progress(d, now);
  const panel = el.createDiv("ig-forest");
  const header = panel.createDiv("ig-forest-head");
  header.createEl("strong", {
    text: t("Level ", "Niveau ") + r.level + " · " + fmt(r.xp) + " XP",
  });
  if (!compact) for (const [name, n, max] of [
    [t("Day", "Jour"), r.today, d.goal],
    [t("Week", "Semaine"), r.week, d.weekGoal],
  ])
    panel.createDiv({
      text: (n >= max ? "✓ " : "○ ") + name + " · " + fmt(n) + " / " + fmt(max),
    });

  button(header, t("Garden Replay", "Replay du verger"), () => require("./replay").replay(p));
  const all = plants(d, p.app.vault.getMarkdownFiles());
  if (!all.length) {
    view.clearOrchard();
    panel.createDiv({
      text: t(
        "Create a Markdown note to plant a folder tree.",
        "Crée une note Markdown pour planter l’arbre de son dossier.",
      ),
    });
    return;
  }
  const controls = panel.createDiv("ig-row");
  const last = Math.max(0, Math.ceil(all.length / 16) - 1),
    page = Math.min(view.page || 0, last);
  if (!last) controls.hidden = true;
  const previous = button(controls, "‹", () => {
    view.page = page - 1;
    view.draw();
  });
  previous.ariaLabel = t("Previous folders", "Dossiers précédents");
  previous.disabled = !page;
  controls.createSpan({ text: page + 1 + " / " + (last + 1) });
  const next = button(controls, "›", () => {
    view.page = page + 1;
    view.draw();
  });
  next.ariaLabel = t("Next folders", "Dossiers suivants");
  next.disabled = page === last;
  const pageItems = all.slice(page * 16, page * 16 + 16);
  const sceneKey = JSON.stringify([
    now.getMonth(),
    t("en", "fr"),
    ...pageItems.map(({ path, count, target, notes }) => [path, count, target, notes.map((f) => f.path)]),
  ]);
  const cache = view.orchardCache;
  if (
    cache &&
    cache.key === sceneKey &&
    view.orchard &&
    pageItems.flatMap(({ notes }) => notes).every((file, i) => file === cache.files[i])
  ) {
    panel.append(cache.scene, cache.info, cache.list, cache.details);
    return;
  }
  view.clearOrchard();
  const scene = panel.createDiv("ig-scene");
  const label = (path) => path === "/" ? t("Vault root", "Racine du coffre") : path;
  const folderLabel = (i) => {
    const { path, count, notes, target } = pageItems[i];
    return label(path) + " · " + fmt(notes.length) +
      (notes.length === 1 ? t(" note", " note") : t(" notes", " notes")) +
      " · " + fmt(count) + t(" words added", " mots ajoutés") + (target && count >= target ? t(" · Goal reached", " · Objectif atteint") : "");
  };
  const canvas = scene.createEl("canvas");
  canvas.ariaLabel = t(
    "3D orchard. Drag to rotate. Folder list below.",
    "Verger 3D. Glisse pour tourner. Liste des dossiers en dessous.",
  );
  const toolbar = scene.createDiv("ig-camera");
  const hint = t(
    "One tree per folder. Drag to rotate, click a tree to see its notes.",
    "Un arbre par dossier. Glisse pour tourner, clique sur un arbre pour voir ses notes.",
  );
  const info = panel.createDiv({ cls: "ig-tree-info", text: hint });
  const list = panel.createEl("details", { cls: "ig-trees" });
  list.createEl("summary", {
    text: t("Folders in this view", "Dossiers de cette vue") + " · " + pageItems.length,
  });
  const details = panel.createDiv("ig-folder-notes");
  function open(i, reveal = true) {
    const folder = pageItems[i];
    if (!folder) return;
    view.selectedGardenFolder = folder.path;
    details.empty();
    details.createEl("h4", { text: folderLabel(i) });
    const targetLine = details.createDiv("ig-row");
    if (folder.target) {
      const percent = Math.floor(folder.count / folder.target * 100);
      targetLine.createSpan({ cls: "ig-desc", text: t("Folder goal: ", "Objectif du dossier : ") + fmt(folder.count) + " / " + fmt(folder.target) + " (" + fmt(percent) + "%)" });
    }
    const input = field(targetLine, t("Word goal", "Objectif en mots"), "", "number");
    input.min = "1";
    input.max = "10000000";
    input.step = "1";
    input.value = folder.target ? String(folder.target) : "";
    input.placeholder = t("No goal", "Aucun objectif");
    button(targetLine, t("Save goal", "Enregistrer l’objectif"), async () => {
      setFolderTarget(d, folder.path, input.value);
      await p.save();
      p.refresh();
    });
    for (const file of folder.notes)
      button(details, file.basename ?? file.path.split("/").pop(), () =>
        p.app.workspace.getLeaf("tab").openFile(file),
      );
    if (reveal) details.scrollIntoView?.({ block: "nearest" });
  }
  for (const i of pageItems.keys()) {
    const b = button(list, folderLabel(i), () => open(i));
    b.onfocus = b.onmouseenter = () => view.orchard?.select(i);
    b.onblur = b.onmouseleave = () => view.orchard?.select(-1);
  }
  const selected = pageItems.findIndex(({ path }) => path === view.selectedGardenFolder);
  if (selected !== -1) open(selected, false);
  function fallback() {
    scene.hidden = true;
    list.open = true;
    info.setText(
      t(
        "3D unavailable. Choose a folder below.",
        "3D indisponible. Choisis un dossier ci-dessous.",
      ),
    );
  }
  function focus(i) {
    info.setText(i < 0 ? hint : folderLabel(i));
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
    files: pageItems.flatMap(({ notes }) => notes),
    scene,
    info,
    list,
    details,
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
  const now = shift(new Date(), 0),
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
module.exports = { garden, embed, plants, progress, folderTarget, setFolderTarget };
