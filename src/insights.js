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
    const seasons = [0, 0, 0, 0],
      tags = new Map();
    for (const [k, n] of s.series)
      seasons[Math.floor((+k.slice(5, 7) % 12) / 3)] += n;
    for (const [path, n] of rank) {
      const file = p.app.vault.getFileByPath(path);
      if (!file) continue;
      const c = p.app.metadataCache.getFileCache(file),
        front = c?.frontmatter?.tags || [];
      for (const tag of new Set(
        [
          ...(c?.tags || []).map((x) => x.tag),
          ...(Array.isArray(front) ? front : [front]),
        ].map((x) => String(x).replace(/^#/, "")),
      ))
        tags.set(tag, (tags.get(tag) || 0) + n);
    }
    const preview = el.createDiv("ig-night"),
      options = el.createEl("details"),
      items = [];
    options.createEl("summary", {
      text: t("Reveal selected names", "Choisir les noms à révéler"),
    });
    for (const [label, list] of [
      [t("Topics", "Sujets"), [...tags].sort((a, b) => b[1] - a[1])],
      [t("Projects", "Projets"), s.folders],
      [t("Notes", "Notes"), rank],
    ]) {
      for (const [name, n] of list.slice(0, 5)) {
        const text = label + " · " + name + " · " + fmt(n);
        const check = require("./ui").field(options, text, false, "checkbox");
        check.onchange = draw;
        items.push({ check, text });
      }
    }
    function draw() {
      preview.empty();
      preview.createEl("strong", {
        text:
          t("My year in Obsidian", "Mon année dans Obsidian") + " · " + year,
      });
      preview.createEl("p", {
        text:
          fmt(s.total) +
          t(" words · ", " mots · ") +
          s.active +
          t(" active days", " jours actifs"),
      });
      seasons.forEach((n, i) =>
        preview.createEl("p", {
          text:
            ["🌲", "🌸", "🌳", "🍁"][i].repeat(
              1 + Math.ceil((3 * n) / Math.max(1, ...seasons)),
            ) +
            " " +
            t(
              ["Winter", "Spring", "Summer", "Autumn"],
              ["Hiver", "Printemps", "Été", "Automne"],
            )[i] +
            " · " +
            fmt(n),
        }),
      );
      preview.createEl("p", {
        text: t("Best streak", "Meilleure série") + " · " + r.longest,
      });
      for (const x of items)
        if (x.check.checked) preview.createEl("p", { text: x.text });
    }
    draw();
    el.createEl("p", {
      text: t(
        "Only the preview is exported. Topics use current tags, projects use folders.",
        "Seul l’aperçu est exporté. Les sujets viennent des tags et les projets des dossiers.",
      ),
    });
    button(el, t("Copy", "Copier"), () =>
      navigator.clipboard.writeText(preview.innerText),
    );
    button(
      el,
      t("Export HTML", "Exporter en HTML"),
      () => {
        const html =
          '<!doctype html><meta charset="utf-8"><title>Ink Garden</title><style>body{background:#102620;color:#f5efd1;font:22px Georgia;text-align:center;padding:40px;overflow-wrap:anywhere}strong{font-size:32px}</style>' +
          preview.outerHTML;
        const link = document.createElement("a");
        link.download = "Ink-Garden-" + year + ".html";
        link.href = URL.createObjectURL(
          new Blob([html], { type: "text/html" }),
        );
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      },
      true,
    );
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
