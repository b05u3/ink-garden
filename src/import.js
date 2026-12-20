const { Notice } = require("obsidian");
const { button, dialog, field, t } = require("./ui");
const { day, parse, fmt } = require("./core");

const sources = [
  ["keep-the-rhythm", "Keep the Rhythm"],
  ["calendar", "Calendar"],
];
const positive = (n) => Number.isSafeInteger(n) && n > 0 && n <= 100000000;
const weekdays = { sunday: 0, monday: 1, saturday: 6 };
const weekLabel = (n) =>
  ({
    0: t("Sunday", "Dimanche"),
    1: t("Monday", "Lundi"),
    6: t("Saturday", "Samedi"),
  })[n];

// Only inspect file metadata when preferences are opened.
async function available(v) {
  const result = [];
  for (const [id, name] of sources) {
    const dir = v.configDir + "/plugins/" + id,
      path = dir + "/data.json";
    try {
      const stat = await v.adapter.stat(path);
      if (
        stat?.type === "file" &&
        stat.size > 2 &&
        (await v.adapter.exists(dir + "/manifest.json"))
      )
        result.push({ id, name, path });
    } catch {
      /* Not available on this device. */
    }
  }
  return result;
}

function extract(id, json, today = day(new Date())) {
  const days = new Map(),
    settings = {};
  const rhythm = id === "keep-the-rhythm";
  if (!rhythm && id !== "calendar") return { days, settings };
  const cfg = rhythm ? json?.settings : json;
  const week = String(
    rhythm ? cfg?.startOfTheWeek : cfg?.weekStart,
  ).toLowerCase();
  if (Object.hasOwn(weekdays, week)) settings.weekStart = weekdays[week];
  if (!rhythm) {
    const n = cfg?.wordsPerDot;
    if (positive(n)) settings.stops = [n, n * 2, n * 3];
    return { days, settings };
  }
  if (cfg?.preferredUnit === "WORD") {
    if (positive(cfg.dailyWritingGoal)) settings.goal = cfg.dailyWritingGoal;
    const stops = cfg.heatmapConfig?.intensityStops;
    const a = [stops?.low, stops?.medium, stops?.high];
    if (a.every(positive) && a[0] < a[1] && a[1] < a[2]) settings.stops = a;
  }
  const colors = cfg?.heatmapConfig?.colors;
  for (const mode of ["light", "dark"]) {
    const color = colors?.[mode]?.[4];
    if (typeof color === "string" && /^#[a-f0-9]{6}$/i.test(color))
      settings[mode] = color;
  }
  const records = json?.stats?.dailyActivity;
  if (!Array.isArray(records)) return { days, settings };
  const seen = new Set();
  for (const row of records) {
    const k = row?.date;
    if (
      typeof k !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(k) ||
      day(parse(k)) !== k ||
      k > today ||
      !Array.isArray(row.changes)
    )
      continue;
    const uid = JSON.stringify([k, row.filePath, row.id ?? row.changes]);
    if (seen.has(uid)) continue;
    seen.add(uid);
    let count = 0;
    for (const c of row.changes) if (positive(c?.w)) count += c.w;
    if (!positive(count)) continue;
    const r = days.get(k) || { total: 0, files: {} };
    r.total += count;
    const path = row.filePath;
    if (
      typeof path === "string" &&
      /\.md$/i.test(path) &&
      !path.includes("\\") &&
      path.split("/").every((x) => x && !x.startsWith("."))
    )
      r.files[path] = (r.files[path] || 0) + count;
    days.set(k, r);
  }
  return { days, settings };
}

function plan(data, days) {
  const add = [],
    enrich = [];
  for (const [k, r] of days) {
    if (data.activity[k]) continue;
    if (!Object.hasOwn(data.days, k)) add.push(k);
    else if (data.days[k] === r.total && Object.keys(r.files).length)
      enrich.push(k);
  }
  return { add, enrich };
}
function apply(data, source, choices) {
  const { days, settings: s } = source;
  const { add, enrich } = plan(data, days);
  if (choices.history) {
    for (const k of add) data.days[k] = days.get(k).total;
    for (const k of [...add, ...enrich]) {
      const files = days.get(k).files;
      if (Object.keys(files).length)
        data.activity[k] = { files: { ...files }, sessions: [] };
    }
  }
  if (choices.goal && s.goal) data.goal = s.goal;
  if (choices.weekStart && s.weekStart !== undefined)
    data.weekStart = s.weekStart;
  if (choices.stops && s.stops)
    data.levels = s.stops.map((x) => (100 * x) / data.goal);
  if (["light", "dark"].includes(choices.color) && s[choices.color])
    data.color = s[choices.color];
  return choices.history ? add.length : 0;
}
function preview(p, source, refresh) {
  dialog(p, source.name, async (el, m) => {
    let parsed;
    try {
      const text = await p.app.vault.adapter.read(source.path);
      parsed = extract(source.id, JSON.parse(text));
    } catch {
      el.setText(
        t(
          "Source unavailable or unreadable.",
          "Source indisponible ou illisible.",
        ),
      );
      return;
    }
    const { days, settings: s } = parsed,
      d = p.data;
    const { add, enrich } = plan(d, days);
    const boxes = {};
    const option = (id, label) =>
      (boxes[id] = field(el, label, false, "checkbox"));
    if (days.size) {
      const words = add.reduce((sum, k) => sum + days.get(k).total, 0);
      el.createEl("p", {
        text: t(
          "Existing daily totals stay unchanged. Counts use positive word changes only.",
          "Les totaux existants restent inchangés. Seuls les ajouts de mots sont comptés.",
        ),
      });
      el.createEl("p", {
        text:
          t("New days", "Jours à ajouter") +
          " · " +
          add.length +
          " (+" +
          fmt(words) +
          t(" words", " mots") +
          ")",
      });
      if (enrich.length)
        el.createEl("p", {
          text:
            t(
              "Matching days with note details to add",
              "Jours identiques à compléter avec les noms des notes",
            ) +
            " · " +
            enrich.length,
        });
      if (add.length || enrich.length)
        option(
          "history",
          t(
            "Writing history and note paths",
            "Historique et chemins des notes",
          ),
        );
    }
    if (s.goal)
      option(
        "goal",
        t("Daily goal", "Objectif quotidien") + " · " + d.goal + " → " + s.goal,
      );
    if (s.weekStart !== undefined)
      option(
        "weekStart",
        t("First day", "Début de semaine") +
          " · " +
          weekLabel(d.weekStart) +
          " → " +
          weekLabel(s.weekStart),
      );
    if (s.stops)
      option(
        "stops",
        t("Heatmap thresholds", "Seuils de la grille") +
          " · " +
          s.stops.join(" / ") +
          t(" words", " mots"),
      );
    for (const mode of ["light", "dark"])
      if (s[mode]) {
        const check = option(
          mode,
          t("Accent", "Couleur") +
            " · " +
            (mode === "light" ? t("light", "clair") : t("dark", "sombre")) +
            " " +
            s[mode],
        );
        check.onchange = () => {
          if (check.checked && boxes[mode === "dark" ? "light" : "dark"])
            boxes[mode === "dark" ? "light" : "dark"].checked = false;
        };
      }
    if (!Object.keys(boxes).length) {
      el.createEl("p", {
        text: t("Nothing to import.", "Aucune donnée à importer."),
      });
      return;
    }
    const row = el.createDiv("ig-row");
    button(row, t("Cancel", "Annuler"), () => m.close());
    const confirm = button(
      row,
      t("Import selection", "Importer la sélection"),
      async () => {
        const selected = Object.fromEntries(
          Object.entries(boxes).map(([k, b]) => [k, b.checked]),
        );
        if (!Object.values(selected).some(Boolean)) return;
        selected.color = selected.dark
          ? "dark"
          : selected.light
            ? "light"
            : null;
        const count = apply(d, parsed, selected);
        const saved = await p.save();
        p.refresh();
        m.close();
        refresh();
        if (saved)
          new Notice(
            t(
              "Import complete. Days added: ",
              "Import terminé. Jours ajoutés : ",
            ) + count,
          );
      },
      true,
    );
    confirm.disabled = true;
    el.addEventListener(
      "change",
      () => (confirm.disabled = !Object.values(boxes).some((b) => b.checked)),
    );
  });
}
async function mountImport(p, slot, refresh) {
  const list = await available(p.app.vault);
  if (!list.length) return;
  slot.createEl("h3", {
    text: t("Import from other plugins", "Importer depuis d’autres extensions"),
  });
  slot.createEl("p", {
    text: t(
      "Preview the available data, then choose what to copy.",
      "Consulte l’aperçu puis coche les données à copier.",
    ),
  });
  for (const source of list)
    button(slot, t("Import from ", "Importer depuis ") + source.name, () =>
      preview(p, source, refresh),
    );
}
module.exports = { mountImport, available, extract, plan, apply };
