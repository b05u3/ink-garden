const { day, shift, parse, fmt } = require("./core");
const { button, date, dialog, picker, t } = require("./ui");

const LIMIT = 12;
const COLORS = ["#9ecf78", "#52a782", "#efb95b", "#86cab5", "#c89ada", "#f38b7b"];
const WIDTH = 900, HEIGHT = 620;
const number = (n) => Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(n) || 0)));
const plus = (a, b) => number(a + b);

function replayFrames(activity, now = new Date(), days = 7) {
  days = [7, 30].includes(days) ? days : 7;
  const keys = Array.from({ length: days }, (_, i) => day(shift(now, i - days + 1)));
  const totals = new Map(), timeline = [];
  for (const key of keys) {
    const changes = new Map();
    for (const [path, n] of Object.entries(activity?.[key]?.files || {})) {
      const amount = number(n);
      if (!amount) continue;
      const folder = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "/";
      totals.set(folder, plus(totals.get(folder) || 0, amount));
      changes.set(folder, plus(changes.get(folder) || 0, amount));
    }
    timeline.push(changes);
  }
  const folders = [...totals].sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0))
    .slice(0, LIMIT).map(([folder]) => folder);
  const cumulative = new Map();
  let total = 0;
  const frames = keys.map((key, i) => {
    let daily = 0;
    for (const [folder, added] of timeline[i]) {
      daily = plus(daily, added);
      cumulative.set(folder, plus(cumulative.get(folder) || 0, added));
    }
    total = plus(total, daily);
    return { key, daily, total, counts: folders.map((f) => cumulative.get(f) || 0) };
  });
  return { folders, frames, omitted: totals.size - folders.length };
}

const xml = (s) => String(s).replace(/[&<>"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
function postcard(frame, words = "words added") {
  const count = number(frame.total);
  const trees = frame.counts.slice(0, LIMIT).map((value, i) => {
    const n = number(value), row = Math.floor(i / 6), slot = i % 6;
    const length = Math.min(6, frame.counts.length - row * 6);
    const x = 450 + (slot - (length - 1) / 2) * 112 + (row ? 12 : -12);
    const y = 392 + row * 108;
    const color = COLORS[i % COLORS.length];
    const g = 0.22 + 0.88 * Math.sqrt(n / (n + 900));
    if (!n) return `<ellipse cx="${x}" cy="${y}" rx="15" ry="5" fill="#426454" opacity=".7"/>`;
    return `<g transform="translate(${x} ${y})"><ellipse rx="39" ry="10" fill="#09221b" opacity=".55"/>
      <g transform="scale(${g.toFixed(3)})"><path d="M-5 0L-3-54L-22-77M3-38L25-66M5 0L4-105" stroke="#ad8258" stroke-width="10" stroke-linecap="round" fill="none"/>
      <circle cx="-24" cy="-88" r="31" fill="${color}" opacity=".72"/><circle cx="23" cy="-85" r="29" fill="${color}" opacity=".82"/>
      <circle cy="-115" r="35" fill="${color}"/><circle cx="-10" cy="-127" r="14" fill="#fff5c8" opacity=".24"/></g></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Ink Garden Replay">
    <defs><linearGradient id="ig-sky" x2="0" y2="1"><stop stop-color="#09291f"/><stop offset="1" stop-color="#22553f"/></linearGradient></defs>
    <rect width="900" height="620" rx="33" fill="url(#ig-sky)"/>
    <circle cx="744" cy="197" r="56" fill="#eacb87" opacity=".85"/>
    <path d="M0 400Q177 217 356 348T900 304V620H0Z" fill="#315b45"/>
    <path d="M0 477Q340 316 607 438Q758 470 900 390V620H0Z" fill="#1e4231"/>
    <path d="M35 521Q398 452 866 518" fill="none" stroke="#8cc18d" stroke-width="2" opacity=".18"/>
    ${trees}
    <g font-family="system-ui,sans-serif"><text x="64" y="82" fill="#d0dfb9" font-size="21" letter-spacing="3">INK GARDEN</text>
      <text x="64" y="143" fill="#f3f4da" font-size="50" font-weight="700">${xml(fmt(count))} ${xml(words)}</text>
      <text x="64" y="576" fill="#b9ceb8" font-size="18">GARDEN REPLAY</text>
      <text x="836" y="576" text-anchor="end" fill="#b9ceb8" font-size="18">INK GARDEN PREMIUM</text></g>
  </svg>`;
}

function savePostcard(el, svg) {
  const win = el.ownerDocument.defaultView;
  const url = win.URL.createObjectURL(new win.Blob([svg], { type: "image/svg+xml" }));
  const a = el.createEl("a");
  a.href = url;
  a.download = "ink-garden-replay.svg";
  a.click();
  a.remove();
  win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
}
function replay(p) {
  return dialog(p, t("Garden Replay", "Replay du verger"), (el, modal) => {
    el.createDiv({ cls: "ig-desc", text: t("Play daily tracked word growth. Images never include names, paths, note text, or dates.", "Rejouez la croissance jour par jour. Les images n’incluent ni noms, ni chemins, ni texte de notes, ni dates.") });
    const row = el.createDiv("ig-row");
    const art = el.createDiv("ig-replay-art");
    const stats = el.createDiv("ig-row");
    const message = stats.createSpan({ cls: "ig-desc" });
    message.setAttribute("aria-live", "polite");
    const slider = el.createEl("input", { type: "range" });
    slider.min = "0";
    slider.setAttribute("aria-label", t("Replay day", "Jour du replay"));
    slider.style.width = "100%";
    const win = el.ownerDocument.defaultView;
    let data, index = 0, timer = null, svg = "";
    const start = () => {
      if (timer !== null) return stop();
      if (index >= data.frames.length - 1) index = 0;
      draw();
      play.setText(t("Pause", "Pause"));
      timer = win.setInterval(() => {
        if (p.stopped || ++index >= data.frames.length - 1) stop();
        if (!p.stopped) draw();
      }, 310);
    };
    const stop = () => {
      if (timer !== null) win.clearInterval(timer);
      timer = null;
      play.setText(t("Play", "Lire"));
    };
    const play = button(row, t("Play", "Lire"), start);
    button(row, t("Save frame as image", "Enregistrer l’image"), () => savePostcard(el, svg));
    const reset = (v) => {
      stop();
      data = replayFrames(p.data.activity, new Date(), Number(v));
      index = data.frames.length - 1;
      slider.max = String(index);
      draw();
    };
    const period = picker(row, [["7", t("Last 7 days", "7 derniers jours")], ["30", t("Last 30 days", "30 derniers jours")]], "7", reset);
    period.setAttribute("aria-label", t("Replay period", "Période du replay"));
    function draw() {
      const frame = data.frames[index];
      slider.value = String(index);
      message.setText(date(parse(frame.key)) + " · +" + fmt(frame.daily) + t(" words that day", " mots ce jour") + (data.omitted ? t(" · showing 12 most active folders", " · 12 dossiers les plus actifs affichés") : ""));
      svg = postcard(frame, t("words added", "mots ajoutés"));
      const image = new win.DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
      art.replaceChildren(el.ownerDocument.importNode(image, true));
    }
    slider.oninput = () => { stop(); index = Number(slider.value); draw(); };
    modal.onClose = stop;
    reset("7");
  });
}
module.exports = { replayFrames, postcard, replay };
