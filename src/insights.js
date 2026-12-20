const { day, parse, shift, fmt, summarize, records } = require("./core");
const { t, date, button, dialog } = require("./ui");
function aggregate(data, series) {
  const files = new Map(),
    hours = Array(24).fill(0);
  for (const [key] of series) {
    const entry = data.activity[key];
    for (const [path, n] of Object.entries(entry?.files || {}))
      files.set(path, (files.get(path) || 0) + n);
    for (const [h, n] of Object.entries(entry?.hours || {}))
      if (Number.isInteger(+h) && +h >= 0 && +h < 24) hours[h] += n;
  }
  return {
    hours,
    rank: [...files].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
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
function renderStats(p, el, s) {
  const { hours, rank } = aggregate(p.data, s.series);
  const max = Math.max(...hours);
  if (max) {
    const grid = el.createDiv("ig-hour-grid"),
      info = el.createDiv();
    hours.forEach((n, h) => {
      const text = h + " h · " + fmt(n) + t(" words", " mots");
      const cell = grid.createDiv(
        "ig-cell ig-" + (n ? Math.ceil((4 * n) / max) : 0),
      );
      cell.title = text;
      cell.tabIndex = 0;
      cell.ariaLabel = text;
      cell.setText(String(h));
      cell.onfocus =
        cell.onmouseenter =
        cell.onclick =
          () => info.setText(text);
      if (n === max && !info.textContent) info.setText(text);
    });
  } else
    el.createEl("small", {
      text: t(
        "Hourly totals begin with your next edits.",
        "Les heures seront comptabilisées dès les prochaines modifications.",
      ),
    });
  el.createEl("h4", {
    text: t(
      "Most edited notes by words added",
      "Notes par nombre de mots ajoutés",
    ),
  });
  for (const [path, n] of rank.slice(0, 8)) {
    const row = el.createDiv("ig-row");
    const b = button(row, path, () => {
      const f = p.app.vault.getFileByPath(path);
      if (f) return p.app.workspace.getLeaf("tab").openFile(f);
    });
    b.disabled = !p.app.vault.getFileByPath(path);
    row.createSpan({ text: fmt(n) });
  }
  if (!rank.length) el.createSpan({ text: "—" });
}
function annual(p, year) {
  dialog(p, "Ink Garden · " + year, (el) => {
    const start = new Date(year, 0, 1, 12),
      end = new Date(year, 11, 31, 12);
    const s = summarize(p.data, start, end),
      r = records(Object.fromEntries(s.series), end);
    const { rank } = aggregate(p.data, s.series);
    el.createEl("h2", { text: fmt(s.total) + t(" words", " mots") });
    for (const [name, value] of [
      [t("Active days", "Jours actifs"), s.active],
      [t("Longest streak", "Meilleure série"), r.longest],
      [t("Best month", "Meilleur mois"), r.month.join(" · ")],
      [t("Best day", "Meilleur jour"), r.best.join(" · ")],
      [t("Top note", "Note la plus travaillée"), rank[0]?.join(" · ") || "—"],
    ])
      el.createEl("p", { text: name + " · " + value });
    renderStats(p, el, s);
  });
}
function snapshots(p) {
  const files = p.app.vault.getMarkdownFiles();
  const bytes = files.reduce((sum, f) => sum + f.stat.size, 0);
  const key = day(new Date());
  p.data.sizes ??= {};
  p.data.sizes[key] = { count: files.length, bytes };
  return files;
}
function vaultPanel(p, el) {
  const points = Object.entries(p.data.sizes || {}).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  const latest = points.at(-1)?.[1];
  if (latest) {
    el.createEl("strong", {
      text:
        fmt(latest.count) +
        t(" notes", " notes") +
        " · " +
        (latest.bytes / 1048576).toFixed(2) +
        " MiB",
    });
    const bars = el.createDiv("ig-bars");
    const recent = points.slice(-60),
      peak = Math.max(1, ...recent.map((x) => x[1].bytes));
    for (const [key, v] of recent) {
      const bar = bars.createDiv();
      bar.style.height = Math.max(2, (v.bytes * 100) / peak) + "%";
      bar.title =
        date(parse(key)) +
        " · " +
        v.count +
        " notes · " +
        (v.bytes / 1048576).toFixed(2) +
        " MiB";
    }
  }
  button(
    el,
    t("Estimate reading time", "Estimer le temps de lecture"),
    async () => {
      const files = snapshots(p);
      let count = 0,
        skipped = 0;
      for (const f of files) {
        if (p.stopped || !el.isConnected) return;
        try {
          count += (
            (await p.app.vault.cachedRead(f)).match(/[\p{L}\p{N}]+/gu) || []
          ).length;
        } catch {
          skipped++;
        }
      }
      p.data.reading = { count, skipped, date: day(new Date()) };
      await p.save();
      p.refresh();
    },
  );
  const r = p.data.reading;
  if (r)
    el.createEl("p", {
      text:
        r.date +
        " · " +
        fmt(r.count) +
        t(" words", " mots") +
        " ≈ " +
        fmt(Math.ceil(r.count / 220)) +
        " min · " +
        r.skipped +
        t(" skipped", " ignorées"),
    });
}
module.exports = {
  aggregate,
  previousMonth,
  renderStats,
  annual,
  snapshots,
  vaultPanel,
};
