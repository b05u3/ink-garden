const { records, day } = require("./core");
const { dialog, button, t } = require("./ui");
const { Buffer } = require("buffer");
const { blob } = require("./api");
function reportBatch(d, s) {
  if (
    !d.statsExport ||
    d.statsScope !== s.config ||
    s.target.visibility !== "private" ||
    !s.target.head
  )
    return [];
  const { md, badge } = report(d.days);
  const out = [];
  const root = ".ink-garden-stats";
  if (s.target.files.has(root) && s.target.files.get(root).type !== "tree")
    return [];
  for (const [name, text] of [
    ["README.md", md],
    ["ink-garden.svg", badge],
  ]) {
    const path = root + "/" + name,
      bytes = Buffer.from(text),
      remote = s.target.files.get(path);
    if (remote && remote.mode !== "100644") return [];
    if (remote?.sha === blob(bytes)) continue;
    if (remote?.sha !== s.bases[path]) return [];
    out.push({ path, bytes });
  }
  return out;
}
function report(days, now = new Date()) {
  const r = records(days, now);
  const count = Object.entries(days).filter(
    ([date, n]) => n > 0 && date <= day(now),
  ).length;
  const number = Number(r.sum) || 0;
  const badge =
    '<svg xmlns="http://www.w3.org/2000/svg" width="232" height="28" role="img" aria-label="Ink Garden: ' +
    number +
    ' words"><rect width="232" height="28" rx="6" fill="#162a26"/><rect x="106" width="126" height="28" rx="6" fill="#13734b"/><g fill="white" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12"><text x="53" y="18">Ink Garden</text><text x="169" y="18">' +
    number +
    " words</text></g></svg>";
  const md = [
    "# Ink Garden",
    "",
    "![Ink Garden](./ink-garden.svg)",
    "",
    "| " + t("Writing", "Écriture") + " | " + day(now) + " |",
    "| --- | ---: |",
    "| " + t("Words", "Mots") + " | " + number + " |",
    "| " + t("Active days", "Jours actifs") + " | " + count + " |",
    "| " + t("Current streak", "Série actuelle") + " | " + r.streak + " |",
    "| " + t("Longest streak", "Meilleure série") + " | " + r.longest + " |",
    "",
  ].join("\n");
  return { md, badge };
}
function preview(p) {
  dialog(p, "README · Ink Garden", (el) => {
    const { md, badge } = report(p.data.days);
    el.createEl("p", {
      text: t(
        "Local preview. These totals contain no note names. Copy both files into the same directory to use the badge.",
        "Aperçu local sans nom de note. Place les deux fichiers dans le même dossier pour utiliser le badge.",
      ),
    });
    for (const [name, content] of [
      ["README.md", md],
      ["ink-garden.svg", badge],
    ]) {
      const row = el.createDiv("ig-row");
      row.createEl("strong", { text: name });
      button(row, t("Copy", "Copier"), () =>
        navigator.clipboard.writeText(content),
      );
      const preview = el.createEl("textarea", { cls: "ig-source" });
      preview.readOnly = true;
      preview.value = content;
      preview.rows = name === "README.md" ? 11 : 3;
    }
  });
}
module.exports = { preview, report, reportBatch };
