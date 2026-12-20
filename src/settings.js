const { PluginSettingTab } = require("obsidian");
const { button, t, field, picker, language } = require("./ui");
const titles = () => ({
  calendar: t("Calendar", "Calendrier"),
  goals: t("Goals", "Objectifs"),
  chart: t("Writing trend", "Évolution"),
  records: t("Records", "Records"),
  garden: t("Garden", "Jardin"),
});
function settings(p, el) {
  const d = p.data;
  el.empty();
  el.addClass("ig-modal");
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
      ["auto", "Auto"],
      ["en", "English"],
      ["fr", "Français"],
    ],
    d.lang,
    (v) => {
      d.lang = v;
      language(v);
      p.save();
      p.refresh();
      settings(p, el);
    },
  );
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
module.exports = { Settings, settings, titles };
