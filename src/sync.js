const { locale } = require("./locale");
const { Buffer } = require("buffer");
const { Notice, MarkdownView } = require("obsidian");
const { diffLines } = require("diff");
const { blob, safePath, comparisonPath, inspect, push, encode } = require("./api");
const { button, dialog, field, t } = require("./ui");
const limit = 20 * 1024 * 1024;
const changed = () =>
  Error(
    t(
      "Files or settings changed. Review again.",
      "Fichiers ou paramètres modifiés. Relancez la comparaison.",
    ),
  );
function identity(d) {
  return JSON.stringify([
    d.user,
    d.repo,
    d.branch,
    d.auth,
    d.exclude,
    d.attach,
    !!d.autoNew,
  ]);
}
function key(target) {
  return JSON.stringify([target.id, target.branch]);
}
function eligible(p, path) {
  return (
    !/^Ink Garden (Restore|Safety) \d+\//i.test(path) &&
    safePath(path, p.data) &&
    !comparisonPath(path).startsWith(comparisonPath(p.app.vault.configDir) + "/")
  );
}
function classify(base, local, remote) {
  if (local === remote) return "same";
  if (!local) return "remote";
  if (!remote) return base ? "deleted" : "new";
  if (remote === base) return "local";
  if (local === base) return "remote";
  return "conflict";
}
const label = (k) =>
  ({
    new: t("New", "Nouveau"),
    local: t("Edited", "Modifié"),
    remote: t("Remote", "Distant"),
    conflict: t("Conflict", "Conflit"),
    deleted: t("Missing on GitHub", "Absent de GitHub"),
  })[k];
// GitHub can contain distinct paths that a local filesystem treats as one.
// An exact match does not make a second spelling safe to ignore.
function collisions(paths) {
  const names = new Map(), blocked = new Set();
  for (const path of paths) {
    const name = comparisonPath(path);
    const previous = names.get(name);
    if (previous !== undefined && previous !== path) {
      blocked.add(previous);
      blocked.add(path);
    } else names.set(name, path);
  }
  return blocked;
}

function scheduledBatch(rows) {
  const batch = [];
  let size = 0, oversize = 0, deferred = 0;
  for (const row of rows) {
    if (row.sha === "oversize" || row.size > limit) {
      oversize++;
    } else if (batch.length >= 500 || size + row.size > limit) {
      deferred++;
    } else {
      batch.push(row);
      size += row.size;
    }
  }
  return { batch, oversize, deferred };
}

async function scan(p, { record = true } = {}) {
  const d = p.data,
    config = identity(d),
    v = p.app.vault;
  const target = await inspect(p.api(), d.repo, d.user, d.branch);
  const baseKey = key(target);
  const bases = record ? (d.bases[baseKey] ??= {}) : { ...(d.bases[baseKey] || {}) };
  let matched = 0, unsupported = 0;
  const rows = [], local = new Set();
  const files = v.getFiles().filter((f) => eligible(p, f.path))
    .map((file) => ({ file, path: file.path }));
  const remotePaths = [...target.files.keys()].filter((path) => eligible(p, path));
  const blocked = collisions([...files.map((f) => f.path), ...remotePaths]);
  for (const { file: f, path } of files) {
    if (blocked.has(path)) continue;
    if (p.stopped || f.path !== path || identity(d) !== config) throw changed();
    const remote = target.files.get(path);
    local.add(path);
    if (remote && !["100644", "100755"].includes(remote.mode)) { unsupported++; continue; }
    const sha =
      f.stat.size > limit
        ? "oversize"
        : blob(Buffer.from(await v.readBinary(f)));
    if (f.path !== path) throw changed();
    const kind = classify(bases[path], sha, remote?.sha);
    if (kind === "same") {
      matched++;
      if (record) bases[path] = sha;
      continue;
    }
    rows.push({ path, sha, remote, kind, size: f.stat.size });
  }
  for (const path of remotePaths) {
    if (blocked.has(path) || local.has(path)) continue;
    const remote = target.files.get(path);
    if (["100644", "100755"].includes(remote.mode))
      rows.push({ path, remote, kind: "remote" });
    else unsupported++;
  }
  if (p.stopped || identity(d) !== config) throw changed();
  const state = { target, config, rows, bases, matched, unsupported, ambiguous: blocked.size };
  if (!record) return state;
  p.changes = rows.filter((r) => r.sha && r.kind !== "remote").length;
  p.dirty.clear();
  p.refresh();
  await p.save();
  return state;
}
function validate(p, state) {
  if (p.stopped || identity(p.data) !== state.config) throw changed();
}
async function read(p, path) {
  const v = p.app.vault,
    f = v.getFileByPath(path);
  if (!f) return null;
  if (f.path !== path) throw changed();
  if (f.stat.size > limit) throw Error("20 MB " + path);
  const bytes = Buffer.from(await v.readBinary(f));
  if (f.path !== path || bytes.length > limit) throw changed();
  for (const l of p.app.workspace.getLeavesOfType("markdown")) {
    const view = l.view;
    if (
      view instanceof MarkdownView &&
      view.file?.path === path &&
      view.editor.getValue().replace(/\r\n/g, "\n") !==
        bytes.toString().replace(/\r\n/g, "\n")
    )
      throw changed();
  }
  return bytes;
}
async function upload(p, state, rows, message, automatic = false) {
  validate(p, state);
  const extras =
    automatic && allowed(p.data, state)
      ? require("./report").reportBatch(p.data, state)
      : [];
  if (automatic && !rows.length && !extras.length) return;
  if (
    (!rows.length && !extras.length) ||
    rows.length > 500 ||
    rows.reduce((n, r) => n + r.size, 0) > limit
  )
    throw Error(
      t(
        "Choose 1–500 files, up to 20 MB.",
        "Sélectionnez 1 à 500 fichiers, 20 Mo maximum.",
      ),
    );
  const batch = [];
  for (const r of rows) {
    if (!eligible(p, r.path)) throw changed();
    const bytes = await read(p, r.path);
    if (!bytes || blob(bytes) !== r.sha) throw changed();
    batch.push({ path: r.path, bytes });
  }
  validate(p, state);
  if (automatic && !allowed(p.data, state)) throw changed();
  if (batch.reduce((total, file) => total + file.bytes.length, 0) > limit)
    throw changed();
  if (
    batch.length + extras.length <= 500 &&
    [...batch, ...extras].reduce((n, r) => n + r.bytes.length, 0) <= limit
  )
    batch.push(...extras);
  const url = await push(state.target, batch, message, p.data.user, () => {
    validate(p, state);
    if (
      extras.length &&
      (!p.data.statsExport || p.data.statsScope !== state.config)
    )
      throw changed();
    if (automatic && !allowed(p.data, state)) throw changed();
  });
  for (const r of batch) state.bases[r.path] = blob(r.bytes);
  p.data.last = {
    url,
    repo: p.data.repo,
    branch: state.target.branch,
    time: Date.now(),
  };
  p.changes = null;
  await p.save();
  p.refresh();
  new Notice(t("Backed up files: ", "Fichiers sauvegardés : ") + batch.length);
}
function allowed(d, s) {
  return !!(
    d.interval &&
    d.pin === key(s.target) &&
    d.scope === identity(d) &&
    s.target.visibility === "private" &&
    s.target.head
  );
}
async function auto(p) {
  const s = await scan(p);
  if (!allowed(p.data, s))
    throw Error(
      t(
        "Check your private backup destination.",
        "Vérifiez la destination privée.",
      ),
    );
  const { batch: rows, oversize, deferred } = scheduledBatch(s.rows.filter(
    (r) => r.kind === "local" || (r.kind === "new" && p.data.autoNew),
  ));
  if (oversize || deferred || s.ambiguous)
    new Notice(
      t("Over 20 MiB: ", "Plus de 20 Mio : ") + oversize +
      t(" · Deferred: ", " · Reportés : ") + deferred +
      t(" · Ambiguous paths: ", " · Chemins ambigus : ") + s.ambiguous,
    );
  if (p.data.receive && p.data.receiveScope === identity(p.data)) {
    const folder = "Ink Garden Safety " + Date.now();
    for (const r of s.rows.filter(
      (r) =>
        r.kind === "remote" &&
        r.sha &&
        r.sha === s.bases[r.path] &&
        /\.md$/i.test(r.path),
    )) {
      validate(p, s);
      if (
        !allowed(p.data, s) ||
        !p.data.receive ||
        p.app.workspace
          .getLeavesOfType("markdown")
          .some((l) => l.view.file?.path === r.path)
      )
        continue;
      const bytes = await fetchBlob(s.target, r.remote);
      const before = await read(p, r.path);
      if (!before || blob(before) !== r.sha) throw changed();
      await require("./timeline").createCopy(p, folder, r.path, before);
      if (
        !allowed(p.data, s) ||
        !p.data.receive ||
        p.app.workspace
          .getLeavesOfType("markdown")
          .some((l) => l.view.file?.path === r.path)
      )
        throw changed();
      await applyRemote(p, s, r, bytes, false, false, true);
    }
  }
  if (rows.length || p.data.statsExport)
    await upload(p, s, rows, "Ink Garden · " + new Date().toISOString(), true);
  if (s.rows.some((r) => ["conflict", "deleted"].includes(r.kind)))
    new Notice(
      t(
        "Some files need manual review.",
        "Certains fichiers nécessitent une vérification.",
      ),
    );
}
async function fetchBlob(target, entry) {
  if (entry.size > limit) throw Error("20 MB");
  const obj = await target.api(
    "repos/" + target.repo + "/git/blobs/" + entry.sha,
  );
  const bytes = Buffer.from(obj.content, "base64");
  if (bytes.length > limit || blob(bytes) !== entry.sha) throw changed();
  return bytes;
}
async function applyRemote(
  p,
  state,
  row,
  bytes,
  copy = false,
  historical = false,
  automatic = false,
) {
  validate(p, state);
  const v = p.app.vault,
    path = row.path;
  if (!eligible(p, path) || blob(bytes) !== row.remote.sha) throw changed();
  const before = await read(p, path);
  if ((before ? blob(before) : undefined) !== row.sha) throw changed();
  let dest = path;
  if (copy) dest = path.replace(/(\.[^.]+)$/, " (GitHub " + Date.now() + ")$1");
  if (before && !copy) {
    if (!/\.md$/i.test(path)) throw changed();
    const content = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes);
    await v.process(v.getFileByPath(path), (current) => {
      validate(p, state);
      if (
        automatic &&
        (!allowed(p.data, state) ||
          !p.data.receive ||
          p.data.receiveScope !== state.config ||
          p.app.workspace
            .getLeavesOfType("markdown")
            .some((l) => l.view.file?.path === path))
      )
        throw changed();
      if (blob(Buffer.from(current)) !== row.sha) throw changed();
      return content;
    });
  } else {
    const parts = dest.split("/");
    parts.pop();
    let folder = "";
    for (const part of parts) {
      folder = folder ? folder + "/" + part : part;
      if (!v.getAbstractFileByPath(folder)) await v.createFolder(folder);
    }
    if (v.getAbstractFileByPath(dest) || (await v.adapter.exists(dest)))
      throw changed();
    validate(p, state);
    await v.createBinary(dest, Uint8Array.from(bytes).buffer);
  }
  if (!copy && !historical) state.bases[path] = row.remote.sha;
  p.changes = null;
  await p.save();
  p.refresh();
  new Notice(t("Saved ", "Enregistré · ") + dest);
}

function compare(p, s, r, historical = false, done = () => {}) {
  dialog(p, r.path, async (el, m) => {
    const local = await read(p, r.path),
      remote = r.remote ? await fetchBlob(s.target, r.remote) : null;
    if ((local ? blob(local) : undefined) !== r.sha) throw changed();
    el.createEl("p", {
      text:
        t("− Local   /   + GitHub", "− Local   /   + GitHub") +
        " · " +
        s.target.repo +
        " / " +
        s.target.branch,
    });
    const md = /\.md$/i.test(r.path);
    if (md) {
      const a = local?.toString() || "",
        b = remote?.toString() || "";
      const parts =
        a.length + b.length < 300000 &&
        diffLines(a, b, { timeout: 300, maxEditLength: 5000 });
      if (parts) {
        const pre = el.createEl("pre", { cls: "ig-diff" });
        for (const part of parts)
          pre.createSpan({
            cls: part.added ? "ig-plus" : part.removed ? "ig-minus" : "",
            text: part.value.replace(
              /^./gm,
              (c) => (part.added ? "+ " : part.removed ? "− " : "  ") + c,
            ),
          });
      } else
        el.createEl("p", {
          text: t(
            "Large diff. Save a copy for review.",
            "Différence volumineuse. Enregistrez une copie.",
          ),
        });
    } else
      el.createEl("p", {
        text: (local?.length || 0) + " → " + (remote?.length || 0) + " bytes",
      });
    if (!remote) return;
    const save = async (copy) =>
      p.lock(async () => {
        await applyRemote(p, s, r, remote, copy, historical);
        m.close();
        done();
      });
    if (local) button(el, t("Keep both", "Garder les deux"), () => save(true));
    if (!local || md) {
      const check =
        local &&
        field(
          el,
          t(
            "Replace the local note with this version",
            "Remplacer la note locale par cette version",
          ),
          false,
          "checkbox",
        );
      button(
        el,
        historical
          ? t("Restore", "Restaurer")
          : t("Pull from GitHub", "Récupérer depuis GitHub"),
        () => {
          if (check && !check.checked)
            throw Error(
              t("Confirm replacement.", "Confirmez le remplacement."),
            );
          return save(false);
        },
        true,
      );
    }
  });
}
function history(p, file) {
  dialog(p, file.path, async (el) => {
    const config = identity(p.data),
      target = await inspect(p.api(), p.data.repo, p.data.user, p.data.branch);
    if (!target.head || !eligible(p, file.path))
      throw Error(t("No history available", "Aucun historique"));
    const path = file.path,
      root = "repos/" + target.repo;
    const commits = await target.api(
      root +
        "/commits?sha=" +
        target.head +
        "&per_page=100&path=" +
        encodeURIComponent(path),
    );
    if (!commits.length) el.setText(t("No commits", "Aucune version"));
    for (const c of commits)
      button(
        el,
        new Date(c.commit.author.date).toLocaleString(locale()) +
          " · " +
          c.commit.message.split("\n")[0],
        async () => {
          const remote = await target.api(
            root + "/contents/" + encode(path) + "?ref=" + c.sha,
          );
          if (remote.type !== "file") throw changed();
          const bytes = await read(p, path);
          compare(
            p,
            { target, config },
            { path, remote, sha: bytes ? blob(bytes) : undefined },
            true,
          );
        },
      );
  });
}
function review(p, file, pull = false) {
  dialog(
    p,
    pull
      ? t("Pull files", "Récupérer des fichiers")
      : t("Review changes", "Vérifier les modifications"),
    async (el, m) => {
      el.setText(t("Comparing files…", "Comparaison en cours…"));
      const s = await p.lock(() => scan(p));
      const rows = s.rows.filter(
        (r) => (!file || r.path === file.path) && (pull ? r.remote : r.sha),
      );
      el.empty();
      el.createEl("strong", {
        text:
          s.target.repo +
          " / " +
          s.target.branch +
          " · " +
          s.target.visibility.toUpperCase(),
      });
      if (s.ambiguous)
        el.createEl("p", {
          text: t("Skipped paths with conflicting case or Unicode spelling: ",
            "Chemins ignorés à cause de la casse ou de la normalisation Unicode : ") + s.ambiguous,
        });
      if (!rows.length) {
        if (!s.ambiguous) el.createEl("p", { text: t("No changes here.", "Aucun changement.") });
        return;
      }
      el.createEl("p", {
        text: pull
          ? t(
              "Open a file to compare and import it.",
              "Ouvrez un fichier pour le comparer et l’importer.",
            )
          : t(
              "Checked files replace GitHub versions. Review conflicts individually.",
              "Les fichiers cochés remplacent les versions GitHub. Vérifiez chaque conflit.",
            ),
      });
      const filter = field(el, t("Filter", "Filtrer"), "", "search"),
        actions = el.createDiv("ig-row"),
        list = el.createDiv("ig-list");
      const chosen = new Set();
      const visible = () =>
        rows.filter((r) =>
          r.path.toLowerCase().includes(filter.value.toLowerCase()),
        );
      let confirm, send;
      function update() {
        if (!send) return;
        confirm.checked = false;
        send.setText(t("Push ", "Envoyer · ") + chosen.size);
      }
      function draw() {
        list.empty();
        for (const r of visible()) {
          const line = list.createDiv("ig-row");
          if (!pull) {
            const c = line.createEl("input", { type: "checkbox" });
            c.checked = chosen.has(r);
            c.ariaLabel = r.path;
            c.onchange = () => {
              if (c.checked) chosen.add(r);
              else chosen.delete(r);
              update();
            };
          }
          line.createSpan({ text: r.path, cls: "ig-desc" });
          button(line, label(r.kind) + " ↗", () =>
            compare(p, s, r, false, () => m.close()),
          );
        }
        update();
      }
      if (!pull) {
        if (file) chosen.add(rows[0]);
        button(
          actions,
          t("Select new & edited", "Nouveaux et modifiés"),
          () => {
            visible()
              .filter((r) => ["local", "new"].includes(r.kind))
              .forEach((r) => chosen.add(r));
            draw();
          },
        );
        button(actions, t("Clear", "Effacer"), () => {
          chosen.clear();
          draw();
        });
        if (!s.target.head)
          el.createEl("p", {
            text: t("Choose one first file.", "Choisissez un premier fichier."),
          });
        const message = field(
          el,
          t("Commit message", "Message du commit"),
          "Update Obsidian notes",
        );
        confirm = field(
          el,
          t(
            "Confirm upload and replacements",
            "Confirmer l’envoi et les remplacements",
          ),
          false,
          "checkbox",
        );
        send = button(
          el,
          "",
          async () => {
            if (!confirm.checked || !message.value.trim())
              throw Error(
                t(
                  "Confirm and enter a message.",
                  "Confirmez et saisissez un message.",
                ),
              );
            await p.lock(() => upload(p, s, [...chosen], message.value.trim()));
            m.close();
          },
          true,
        );
      }
      filter.oninput = draw;
      draw();
    },
  );
}
module.exports = {
  eligible,
  collisions,
  scheduledBatch,
  fetchBlob,
  identity,
  key,
  scan,
  auto,
  review,
  history,
  allowed,
  applyRemote,
  classify,
  upload,
};
