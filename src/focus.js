const { day } = require("./core");
const { button, dialog, t, field } = require("./ui");
const { Notice } = require("obsidian");
function tick(p, now = Date.now()) {
  const f = p.data.focus;
  if (!f?.end) return;
  if (now >= f.end) {
    if (!f.phase) {
      const k = day(new Date(f.end));
      f.flowers[k] = (f.flowers[k] || 0) + 1;
      f.round = (f.round + 1) % 4;
      f.phase = f.round ? 1 : 2;
    } else f.phase = 0;
    f.end = f.left = null;
    new Notice(
      f.phase
        ? t("A flower bloomed", "Une fleur a éclos")
        : t("Break complete", "Pause terminée"),
    );
    p.save();
    p.refresh();
    p.focusDraw?.();
  } else {
    for (const l of p.app.workspace.getLeavesOfType("ink-garden-calendar"))
      l.view.updateClock?.();
    p.focusClock?.();
  }
}
function retreat(p) {
  dialog(p, t("Secret garden", "Jardin secret"), (el, m) => {
    p.focusDraw = () => {
      el.empty();
      p.focusClock = timer(p, el, true);
    };
    m.onClose = () => {
      p.focusDraw = null;
      p.focusClock = null;
    };
    p.focusDraw();
  });
}
function timer(p, el, large = false) {
  const f = (p.data.focus ??= {
      minutes: [25, 5, 15],
      phase: 0,
      round: 0,
      flowers: {},
    }),
    duration = f.minutes[f.phase] * 60000;
  const titles = [
    t("Focus", "Concentration"),
    t("Breathe", "Respiration"),
    t("Long break", "Grande pause"),
  ];
  const sky = el.createDiv("ig-night");
  sky.createDiv({
    text:
      titles[f.phase] + " · " + (f.phase ? f.round || 4 : f.round + 1) + " / 4",
  });
  const clock = sky.createDiv("ig-moon");
  const bed = sky.createDiv("ig-bed");
  const count = f.flowers[day(new Date())] || 0;
  sky.createDiv({ text: count + t(" blooms today", " fleurs aujourd’hui") });
  function update() {
    const left = Math.max(0, f.end ? f.end - Date.now() : (f.left ?? duration)),
      seconds = Math.ceil(left / 1000),
      progress = 1 - left / duration;
    clock.setText(
      String(Math.floor(seconds / 60)).padStart(2, "0") +
        ":" +
        String(seconds % 60).padStart(2, "0"),
    );
    clock.style.setProperty("--arc", progress * 360 + "deg");
    bed.setText(
      "🌷".repeat(Math.min(count, 8)) +
        (f.phase ? "🦋" : progress < 0.3 ? "🌱" : progress < 0.7 ? "🌿" : "🌹"),
    );
  }
  update();
  const row = el.createDiv("ig-row ig-focus-controls");
  function save() {
    p.save();
    p.refresh();
    p.focusDraw?.();
  }
  button(
    row,
    f.end
      ? t("Pause", "Suspendre")
      : f.left
        ? t("Resume", "Reprendre")
        : t("Start", "Démarrer"),
    () => {
      if (f.end && Date.now() >= f.end) return tick(p);
      if (f.end) {
        f.left = Math.max(1, f.end - Date.now());
        f.end = null;
      } else f.end = Date.now() + (f.left ?? duration);
      save();
    },
    true,
  );
  if (f.end || f.left)
    button(row, t("Reset", "Recommencer"), () => {
      f.end = f.left = null;
      save();
    });
  if (f.phase)
    button(row, t("Skip break", "Passer la pause"), () => {
      f.phase = 0;
      f.end = f.left = null;
      save();
    });
  if (!large)
    button(row, t("Secret garden", "Jardin secret"), () => retreat(p));
  if (large && !f.end && !f.left) {
    const options = el.createEl("details");
    options.createEl("summary", {
      text: t("Duration in minutes", "Durées en minutes"),
    });
    const inputs = titles.map((name, i) =>
      field(options, name, f.minutes[i], "number"),
    );
    button(options, t("Apply", "Appliquer"), () => {
      const values = inputs.map((x) => +x.value);
      if (!values.every((n) => Number.isInteger(n) && n >= 1 && n <= 180))
        throw Error("1 – 180 min");
      f.minutes = values;
      save();
    });
  }
  return update;
}
module.exports = { tick, timer, retreat };
