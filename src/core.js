const day = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
function shift(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
}
const fmt = (n) => n.toLocaleString();
const words = (s) =>
  (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu) || []).length;
function added(tr) {
  if (
    !tr.docChanged ||
    !["input", "delete", "move", "undo", "redo"].some((t) =>
      tr.isUserEvent(t),
    ) ||
    tr.isUserEvent("undo") ||
    tr.isUserEvent("redo") ||
    tr.isUserEvent("move")
  )
    return 0;
  let n = 0;
  tr.changes.iterChanges((a, b, c, d, insert) => {
    if (c === d) return;
    const doc = tr.startState.doc;
    const l = doc.sliceString(Math.max(0, a - 2), a),
      r = doc.sliceString(b, b + 2);
    n += Math.max(
      0,
      words(l + insert.toString() + r) - words(l + doc.sliceString(a, b) + r),
    );
  });
  return n;
}
function periodBounds(today, period, anchor, weekStart = 1) {
  const d = anchor || today;
  if (period === "month")
    return [
      new Date(d.getFullYear(), d.getMonth(), 1, 12),
      new Date(d.getFullYear(), d.getMonth() + 1, 0, 12),
    ];
  if (period === "week") {
    const first = shift(d, -((d.getDay() + 7 - weekStart) % 7));
    return [first, shift(first, 6)];
  }
  if (period === "today") return [d, d];
  if (["3", "6", "rolling"].includes(period)) {
    const months = period === "rolling" ? 12 : +period;
    const last = new Date(
      today.getFullYear(),
      today.getMonth() - months + 1,
      0,
      12,
    );
    return [
      shift(
        new Date(
          last.getFullYear(),
          last.getMonth(),
          Math.min(last.getDate(), today.getDate()),
          12,
        ),
        1,
      ),
      today,
    ];
  }
  return [new Date(+period, 0, 1, 12), new Date(+period, 11, 31, 12)];
}

const parse = (k) => new Date(k + "T12:00:00");
function logEdit(data, path, n, time = Date.now()) {
  const k = day(new Date(time)),
    record = (data.activity[k] ??= { files: {}, sessions: [] });
  data.days[k] = (data.days[k] || 0) + n;
  record.files[path] = (record.files[path] || 0) + n;
  const prev = record.sessions.at(-1);
  if (prev && time >= prev.end && time - prev.end <= 120000) {
    prev.end = time;
    prev.words += n;
  } else record.sessions.push({ start: time, end: time, words: n });
}
function summarize(data, start, end) {
  const series = [],
    folders = new Map();
  let total = 0,
    active = 0,
    ms = 0,
    sessions = 0,
    known = 0;
  for (let d = start; d <= end; d = shift(d, 1)) {
    const key = day(d),
      n = data.days[key] || 0,
      detail = data.activity[key];
    series.push([key, n]);
    total += n;
    if (n) active++;
    for (const [path, count] of Object.entries(detail?.files || {})) {
      const folder = path.includes("/") ? path.split("/")[0] : "/";
      folders.set(folder, (folders.get(folder) || 0) + count);
      known += count;
    }
    for (const s of detail?.sessions || []) {
      sessions++;
      ms += s.end - s.start;
    }
  }
  return {
    series,
    folders: [...folders].sort((a, b) => b[1] - a[1]),
    total,
    active,
    ms,
    sessions,
    unknown: Math.max(0, total - known),
  };
}
function records(days, today) {
  let best = ["", 0],
    longest = 0,
    run = 0,
    last = "",
    sum = 0;
  const months = new Map();
  for (const k of Object.keys(days).sort()) {
    if (!days[k] || k > day(today)) continue;
    if (days[k] > best[1]) best = [k, days[k]];
    sum += days[k];
    run = last === day(shift(parse(k), -1)) ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = k;
    const m = k.slice(0, 7);
    months.set(m, (months.get(m) || 0) + days[k]);
  }
  return {
    best,
    longest,
    sum,
    month: [...months].sort((a, b) => b[1] - a[1])[0] || ["", 0],
    streak: last === day(today) || last === day(shift(today, -1)) ? run : 0,
  };
}
function previousMonth(start, end) {
  const last = new Date(start.getFullYear(), start.getMonth(), 0, 12);
  const first = new Date(last.getFullYear(), last.getMonth(), 1, 12);
  return [
    first,
    shift(end, 1).getDate() === 1
      ? last
      : shift(first, Math.min(end.getDate(), last.getDate()) - 1),
  ];
}
module.exports = {
  previousMonth,
  day,
  shift,
  fmt,
  added,
  periodBounds,
  parse,
  logEdit,
  summarize,
  records,
};
