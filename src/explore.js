const { button, dialog, t, picker } = require("./ui");
const { day } = require("./core");
const { Platform, requestUrl } = require("obsidian");
const { blob } = require("./api");
const { Buffer } = require("buffer");
const stop = new Set(
  "pour dans avec cette sans sont elle nous vous cela tout mais plus comme avant après entre depuis alors aussi quel quels quelle quand peut leur même sous dont autre tous étaient avoir être ainsi très fait encore donc your from into when with that than this then these some they there been have were what will which where about after before only through".split(
    " ",
  ),
);
function terms(text) {
  const count = new Map();
  const tokens =
    text
      .toLowerCase()
      .replace(/^---\r?\n[\s\S]*?\n---\s*/, "")
      .replace(/\x60{3}[\s\S]*?\x60{3}|https?:\/\/\S+/g, " ")
      .match(/\p{L}[\p{L}\p{N}]{3,}/gu) || [];
  for (const w of tokens)
    if (!stop.has(w)) count.set(w, (count.get(w) || 0) + 1);
  return [...count]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 40)
    .map((x) => x[0]);
}
function similarity(a, b) {
  if (!a.length || !b.length) return 0;
  const set = new Set(a);
  return b.filter((w) => set.has(w)).length / Math.sqrt(a.length * b.length);
}
function orphans(files, links) {
  const linked = new Set();
  for (const [a, edges] of Object.entries(links || {}))
    for (const b of Object.keys(edges))
      if (a !== b && a.endsWith(".md") && b.endsWith(".md")) {
        linked.add(a);
        linked.add(b);
      }
  return files.filter((f) => !linked.has(f.path));
}
function daily(files, now = new Date()) {
  const old = files
    .filter((f) => f.stat.mtime < +now - 30 * 86400000)
    .sort((a, b) => a.path.localeCompare(b.path));
  return old[Number(day(now).replaceAll("-", "")) % old.length];
}
function link(p, el, file, label = file.path) {
  const b = button(el, label, () =>
    p.app.workspace.getLeaf("tab").openFile(file),
  );
  b.addClass("ig-note-link");
}
function explore(p, file) {
  dialog(p, t("Explore notes", "Explorer les notes"), (el) => {
    const v = p.app.vault,
      files = v.getMarkdownFiles(),
      links = p.app.metadataCache.resolvedLinks;
    const today = daily(files);
    if (today) {
      el.createEl("h4", {
        text: t("Rediscover today", "À relire aujourd’hui"),
      });
      link(p, el, today);
    }
    if (!files.length) return;
    const choices = files.slice().sort((a, b) => a.path.localeCompare(b.path));
    const select = picker(
      el,
      choices.map((f) => [f.path, f.path]),
      file?.path || choices[0].path,
      () => out.empty(),
    );
    const controls = el.createDiv("ig-row"),
      out = el.createDiv();
    const active = () => v.getFileByPath(select.value);
    button(controls, t("Orphans", "Orphelines"), () => {
      out.empty();
      const isolated = orphans(files, links);
      out.createEl("p", {
        text:
          String(isolated.length) +
          t(
            " without incoming or outgoing note links",
            " sans lien entrant ou sortant vers une note",
          ),
      });
      for (const f of isolated) link(p, out, f);
    });
    button(
      controls,
      t("Find links and duplicates", "Liens et doublons"),
      async () => {
        const focus = active();
        if (!focus) return;
        controls.inert = true;
        try {
          out.empty();
          const status = out.createEl("p", {
            text: t("Analyzing locally…", "Analyse locale…"),
          });
          const vocab = terms(await v.cachedRead(focus)),
            matches = [],
            groups = new Map();
          let missing = 0;
          for (const [i, f] of files.entries()) {
            if (!out.isConnected || p.stopped) return;
            if (i % 30 === 0) {
              status.setText(i + " / " + files.length);
              await new Promise((r) => setTimeout(r, 0));
            }
            try {
              const text = (await v.cachedRead(f))
                .trim()
                .replace(/\r\n/g, "\n");
              if (!text) continue;
              const hash = blob(Buffer.from(text));
              if (!groups.has(hash)) groups.set(hash, []);
              groups.get(hash).push(f);
              if (f.path !== focus.path) {
                const score = similarity(vocab, terms(text));
                if (score >= 0.15) matches.push({ f, score });
              }
            } catch {
              missing++;
            }
          }
          if (active()?.path !== focus.path) return;
          status.setText(
            t("Suggested tags", "Étiquettes proposées") +
              " · " +
              vocab
                .slice(0, 6)
                .map((w) => "#" + w)
                .join(" "),
          );
          if (missing)
            out.createDiv({ text: missing + t(" skipped", " ignorées") });
          out.createEl("h4", {
            text: t(
              "Related notes · + suggests a new link",
              "Notes proches · + indique un lien possible",
            ),
          });
          const sorted = matches.sort((a, b) => b.score - a.score).slice(0, 15);
          if (!sorted.length) out.createSpan({ text: "—" });
          for (const { f, score } of sorted)
            link(
              p,
              out,
              f,
              (links?.[focus.path]?.[f.path] ? "" : " + ") +
                Math.round(score * 100) +
                "% · " +
                f.path,
            );
          const dup = [...groups.values()].filter((g) => g.length > 1);
          out.createEl("h4", {
            text:
              t("Duplicate groups", "Groupes de doublons") + " · " + dup.length,
          });
          for (const group of dup) {
            const line = out.createDiv("ig-row");
            for (const f of group) link(p, line, f);
          }
        } finally {
          controls.inert = false;
        }
      },
    );
    if (Platform.isDesktopApp)
      button(controls, "Ollama", async () => {
        const base = "http://127.0.0.1:11434/api/";
        const models = (await requestUrl(base + "tags")).json.models.filter(
          (x) => !x.remote_host && !x.remote_model && !/cloud/i.test(x.name),
        );
        out.empty();
        if (!models.length) {
          out.setText(t("No local model", "Aucun modèle local"));
          return;
        }
        const model = picker(
          out,
          models.map((x) => [x.name, x.name]),
          models[0].name,
          () => {},
        );
        const words = terms(await v.cachedRead(active()))
          .slice(0, 18)
          .join(", ");
        out.createEl("p", {
          text: t(
            "Only these keywords will go to local Ollama.",
            "Seuls ces mots-clés seront transmis à Ollama local.",
          ),
        });
        out.createDiv({ text: words });
        const result = out.createEl("p");
        button(
          out,
          t("Suggest tags locally", "Suggérer des tags en local"),
          async () => {
            if (!words) return;
            const body = JSON.stringify({
              model: model.value,
              stream: false,
              prompt:
                t(
                  "Suggest five concise tags for these terms: ",
                  "Propose cinq tags concis pour ces termes : ",
                ) + words,
              options: { num_predict: 120 },
            });
            result.setText(
              (
                await requestUrl({
                  url: base + "generate",
                  method: "POST",
                  contentType: "application/json",
                  body,
                })
              ).json.response,
            );
          },
        );
      });
  });
}
module.exports = { explore, terms, similarity, orphans, daily };
