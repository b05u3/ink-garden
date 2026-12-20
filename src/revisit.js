const { button, dialog, t } = require("./ui");
const { terms, similarity } = require("./explore");
const { day, periodBounds } = require("./core");
const { blob } = require("./api");
const { Buffer } = require("buffer");

const digest = (s) => blob(Buffer.from(s));
const archive = "Archives Ink Garden";
function describe(file, text, now) {
  const clean = text.replace(/\r\n/g, "\n").trim();
  return {
    path: file.path,
    hash: digest(text),
    normalized: clean ? digest(clean) : null,
    words: terms(clean),
    age: Math.max(0, Math.floor((now - file.stat.mtime) / 86400000)),
    tasks: (clean.match(/^\s*[-*+] \[ \] /gm) || []).length,
  };
}
function select(notes, links, week, ignored = []) {
  const groups = new Map(),
    weekly = [],
    queue = [],
    seen = new Set(ignored);
  const recent = notes
    .filter((x) => x.age < 7)
    .sort((a, b) => a.age - b.age)
    .slice(0, 40);
  const add = (kind, a, b, reason, score) => {
    const id = digest(JSON.stringify([kind, a.path, b?.path, a.hash, b?.hash]));
    if (!seen.has(id)) queue.push({ kind, a, b, reason, score, id });
  };
  for (const a of notes) {
    if (!a.normalized) continue;
    const duplicate = groups.get(a.normalized);
    if (duplicate) {
      add(
        "duplicate",
        a,
        duplicate,
        t("Identical text", "Texte identique"),
        100,
      );
      continue;
    }
    groups.set(a.normalized, a);
    if (a.age < 7) continue;
    let best = 0,
      b = null,
      shared = [];
    for (const other of recent) {
      const score = similarity(a.words, other.words);
      if (score <= best) continue;
      const common = a.words.filter((w) => other.words.includes(w));
      if (common.length >= 2 && score >= 0.16) {
        best = score;
        b = other;
        shared = common.slice(0, 3);
      }
    }
    const reason = [
      a.age + t(" days without edits", " jours sans modification"),
    ];
    if (a.tasks)
      reason.push(a.tasks + t(" unchecked tasks", " tâches non cochées"));
    if (b)
      reason.push(
        t("In common with ", "En commun avec ") +
          b.path +
          " · " +
          shared.join(", "),
      );
    const why = reason.join(" — ");
    if (b && !links[a.path]?.[b.path] && !links[b.path]?.[a.path])
      add("link", a, b, why, 50 + best);
    else if (a.age >= 30) add("old", a, null, why, Math.min(a.age, 365) / 10);
    weekly.push({
      a,
      b,
      reason: why,
      score: best * 100 + Math.min(a.tasks, 5) * 4 + Math.min(365, a.age) / 60,
      tie: digest(week + a.path),
    });
  }
  const sorted = weekly.sort(
    (x, y) => y.score - x.score || x.tie.localeCompare(y.tie),
  );
  const ordered = queue.sort((a, b) => b.score - a.score);
  const first = ["duplicate", "link", "old"]
    .map((k) => ordered.find((x) => x.kind === k))
    .filter(Boolean);
  return {
    weekly: sorted.slice(0, 3),
    queue: [...new Set([...first, ...ordered])].slice(0, 10),
  };
}
async function check(p, n) {
  const v = p.app.vault,
    f = v.getFileByPath(n.path);
  if (
    p.stopped ||
    !f ||
    digest(await v.read(f)) !== n.hash ||
    p.app.workspace
      .getLeavesOfType("markdown")
      .some(
        (l) =>
          l.view.file?.path === n.path &&
          l.view.editor &&
          digest(l.view.editor.getValue().replace(/\r\n/g, "\n").trim()) !==
            n.normalized,
      )
  )
    throw Error(
      t("Note changed. Reopen review.", "Note modifiée. Relance le rangement."),
    );
  return f;
}
async function commit(p, item, action, expected) {
  const v = p.app.vault,
    { a, b } = item;
  const file = await check(p, a),
    other = b && (await check(p, b));
  if (action === "link" && other) {
    const link = p.app.fileManager.generateMarkdownLink(other, a.path);
    if (link !== expected || file.path !== a.path || other.path !== b.path)
      throw Error("Preview changed");
    await v.process(file, (text) => {
      if (
        p.stopped ||
        digest(text) !== a.hash ||
        file.path !== a.path ||
        other.path !== b.path ||
        text.includes(link)
      )
        throw Error(
          t("Changed or already linked", "Note modifiée ou déjà liée"),
        );
      return text + "\n\n" + link + "\n";
    });
  } else if (action === "archive") {
    const dest = archive + "/" + a.path;
    if (dest !== expected || (await v.adapter.exists(dest)))
      throw Error(t("Destination exists", "Destination déjà utilisée"));
    const folders = dest.split("/");
    folders.pop();
    let dir = "";
    for (const segment of folders) {
      dir = dir ? dir + "/" + segment : segment;
      if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir);
    }
    await check(p, a);
    if (b) await check(p, b);
    if (file.path !== a.path || (await v.adapter.exists(dest)))
      throw Error("Preview changed");
    await p.app.fileManager.renameFile(file, dest);
  } else throw Error("Invalid action");
}
function revisit(p, tidy = false) {
  dialog(
    p,
    tidy
      ? t("Ten-minute tidy", "Ranger mon coffre en 10 minutes")
      : t("Pick up where I left off", "Reprendre là où j’en étais"),
    async (el, m) => {
      const v = p.app.vault,
        now = new Date(),
        week = day(periodBounds(now, "week", null, p.data.weekStart)[0]);
      const status = el.createEl("p"),
        notes = [];
      let closed = false,
        skipped = 0;
      m.onClose = () => {
        closed = true;
      };
      const files = v
        .getMarkdownFiles()
        .filter(
          (f) =>
            !f.path.startsWith(archive + "/") &&
            !/^Ink Garden (Safety|Restore) \d+\//.test(f.path),
        );
      for (const [i, f] of files.entries()) {
        if (closed || p.stopped) return;
        if (i % 20 === 0) {
          status.setText(
            t("Local review ", "Analyse locale ") + i + " / " + files.length,
          );
          await new Promise((r) => setTimeout(r, 0));
        }
        try {
          notes.push(describe(f, await v.cachedRead(f), now));
        } catch {
          skipped++;
        }
      }
      const result = select(
        notes,
        p.app.metadataCache.resolvedLinks || {},
        week,
        p.data.ignored,
      );
      const open = (root, n) =>
        button(root, n.path, async () => {
          const f = v.getFileByPath(n.path);
          if (f) {
            await p.app.workspace.getLeaf("tab").openFile(f);
            m.close();
          }
        });
      status.setText(
        t("Week of ", "Semaine du ") +
          week +
          (skipped ? " · " + skipped + t(" skipped", " ignorées") : ""),
      );
      if (!tidy) {
        const previous = p.data.weekly;
        const picks =
          previous?.week === week
            ? previous.paths
                .map((path) => notes.find((n) => n.path === path))
                .filter(Boolean)
            : [];
        const list = [];
        for (const a of picks) {
          const match = select(
            [a, ...notes.filter((n) => n.age < 7 && n.path !== a.path)],
            {},
            week,
          ).weekly[0];
          if (match) list.push(match);
        }
        for (const r of result.weekly)
          if (list.length < 3 && !list.some((x) => x.a.path === r.a.path))
            list.push(r);
        if (!list.length) {
          el.createEl("p", {
            text: t(
              "No notes older than a week.",
              "Aucune note datant d’au moins sept jours.",
            ),
          });
          return;
        }
        if (closed || p.stopped) return;
        p.data.weekly = { week, paths: list.map((r) => r.a.path) };
        p.save();
        for (const r of list) {
          const card = el.createDiv("ig-panel");
          open(card, r.a);
          card.createEl("p", { text: r.reason });
          if (r.b) open(card, r.b);
        }
        return;
      }
      m.modalEl?.addClass("ig-review-wide");
      let index = 0;
      const area = el.createDiv(),
        start = Date.now();
      async function draw() {
        area.empty();
        const item = result.queue[index];
        if (!item || Date.now() - start >= 600000) {
          area.setText(
            t("Session complete", "Séance terminée") +
              " · " +
              index +
              " / " +
              result.queue.length,
          );
          return;
        }
        const { a, b, kind } = item;
        area.createEl("strong", {
          text:
            index +
            1 +
            " / " +
            result.queue.length +
            " · " +
            {
              link: t("Missing link", "Lien manquant"),
              old: t("Forgotten note", "Note oubliée"),
              duplicate: t("Duplicate", "Doublon"),
            }[kind],
        });
        area.createEl("p", { text: item.reason });
        const pair = area.createDiv("ig-pair");
        for (const n of [a, b].filter(Boolean)) {
          const col = pair.createDiv();
          open(col, n);
          const file = v.getFileByPath(n.path);
          if (!file) {
            col.setText(t("Moved", "Déplacée"));
            continue;
          }
          const text = await v.read(file);
          col.createEl("pre", {
            text: text.slice(0, 6000) + (text.length > 6000 ? "…" : ""),
          });
        }
        const controls = area.createDiv("ig-row"),
          confirm = area.createDiv();
        const next = async () => {
          index++;
          await draw();
        };
        const ask = async (action) => {
          confirm.empty();
          await check(p, a);
          const expected =
            action === "archive"
              ? archive + "/" + a.path
              : p.app.fileManager.generateMarkdownLink(
                  await check(p, b),
                  a.path,
                );
          confirm.createEl("p", {
            text:
              action === "archive"
                ? t(
                    "Move the left note. Obsidian may update links.",
                    "Déplacer la note de gauche. Obsidian peut actualiser les liens.",
                  )
                : t(
                    "Append to the left note",
                    "Ajouter à la fin de la note de gauche",
                  ),
          });
          confirm.createEl("pre", { text: expected });
          button(confirm, t("Cancel", "Annuler"), () => confirm.empty());
          button(
            confirm,
            t("Confirm", "Confirmer"),
            async () => {
              if (
                closed ||
                Date.now() - start >= 600000 ||
                result.queue[index] !== item
              )
                throw Error(t("Review expired", "Aperçu expiré"));
              area.inert = true;
              try {
                await p.lock(() => commit(p, item, action, expected));
                await next();
              } finally {
                area.inert = false;
              }
            },
            true,
          );
        };
        if (b) button(controls, t("Link", "Relier"), () => ask("link"));
        button(controls, t("Archive", "Archiver"), () => ask("archive"));
        button(controls, t("Skip", "Passer"), next);
        button(
          controls,
          t("Ignore until edited", "Ignorer jusqu’à modification"),
          async () => {
            p.data.ignored = [...(p.data.ignored || []), item.id].slice(-1000);
            await p.save();
            await next();
          },
        );
      }
      await draw();
    },
  );
}
module.exports = { select, describe, commit, revisit };
