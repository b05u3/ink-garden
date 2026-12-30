const { locale } = require("./locale");
const { t, button, field, dialog } = require("./ui");
const { inspect, comparisonPath } = require("./api");
const { identity, fetchBlob, eligible } = require("./sync");
const { day, parse } = require("./core");
function entries(p, tree) {
  if (tree.truncated)
    throw Error(t("Incomplete tree", "Arborescence incomplète"));
  const paths = new Set(),
    out = [];
  for (const file of tree.tree) {
    if (!["100644", "100755"].includes(file.mode) || !eligible(p, file.path))
      continue;
    const name = comparisonPath(file.path);
    if (paths.has(name)) throw Error(t("Duplicate paths", "Chemins en double"));
    paths.add(name);
    out.push(file);
  }
  return out;
}
async function createCopy(p, folder, path, bytes) {
  const v = p.app.vault;
  if (
    !eligible(p, path) ||
    !/^Ink Garden (Restore|Safety) [0-9]+$/.test(folder)
  )
    throw Error("Invalid path");
  const dest = folder + "/" + path,
    parts = dest.split("/");
  parts.pop();
  let dir = "";
  for (const part of parts) {
    dir = dir ? dir + "/" + part : part;
    if (!v.getAbstractFileByPath(dir)) await v.createFolder(dir);
  }
  if (
    p.stopped ||
    v.getAbstractFileByPath(dest) ||
    (await v.adapter.exists(dest))
  )
    throw Error(t("Copy cancelled", "Copie annulée"));
  await v.createBinary(dest, Uint8Array.from(bytes).buffer);
}
function timeline(p) {
  dialog(
    p,
    t("Backup timeline", "Chronologie des sauvegardes"),
    async (el, modal) => {
      const d = p.data,
        config = identity(d),
        api = p.api(),
        v = p.app.vault;
      const target = await inspect(api, d.repo, d.user, d.branch);
      if (!target.head) throw Error(t("Empty repository", "Dépôt vide"));
      const root = "repos/" + target.repo;
      const until = field(
        el,
        t("At end of day", "En fin de journée"),
        day(new Date()),
        "date",
      );
      const list = el.createDiv("ig-timeline"),
        preview = el.createDiv();
      let generation = 0,
        closed = false;
      modal.onClose = () => {
        closed = true;
      };
      async function load() {
        const id = ++generation;
        list.empty();
        preview.empty();
        const date = parse(until.value);
        date.setHours(23, 59, 59, 999);
        const commits = await api(
          root +
            "/commits?sha=" +
            target.head +
            "&per_page=50&until=" +
            encodeURIComponent(date.toISOString()),
        );
        if (id !== generation) return;
        if (!commits.length)
          list.setText(t("No earlier commits", "Aucune version antérieure"));
        for (const commit of commits)
          button(
            list,
            new Date(commit.commit.committer.date).toLocaleString(locale()) +
              " · " +
              commit.commit.message.split("\n")[0],
            async () => {
              const selected = ++generation;
              preview.empty();
              const tree = await api(
                root + "/git/trees/" + commit.sha + "?recursive=1",
              );
              if (selected !== generation) return;
              const files = entries(p, tree);
              const folder = "Ink Garden Restore " + Date.now();
              const status = preview.createEl("p", {
                text:
                  commit.sha.slice(0, 8) +
                  " · " +
                  files.length +
                  t(" eligible files in ", " fichiers admissibles dans ") +
                  folder,
              });
              if (!files.length) return;
              const confirm = field(
                preview,
                t(
                  "Create separate copies only",
                  "Créer uniquement des copies séparées",
                ),
                false,
                "checkbox",
              );
              const run = button(
                preview,
                t("Restore copies", "Restaurer les copies"),
                () =>
                  p.lock(async () => {
                    if (
                      !confirm.checked ||
                      selected !== generation ||
                      config !== identity(d) ||
                      (await v.adapter.exists(folder))
                    )
                      throw Error(t("Review again", "Vérifie la sélection"));
                    let n = 0;
                    for (const file of files) {
                      if (
                        closed ||
                        p.stopped ||
                        selected !== generation ||
                        config !== identity(d)
                      )
                        break;
                      const bytes = await fetchBlob(target, file);
                      if (
                        closed ||
                        p.stopped ||
                        selected !== generation ||
                        config !== identity(d)
                      )
                        break;
                      await createCopy(p, folder, file.path, bytes);
                      status.setText(
                        folder + " · " + ++n + " / " + files.length,
                      );
                    }
                    if (n === files.length) run.remove();
                  }),
                true,
              );
            },
          );
      }
      until.onchange = () => load().catch((e) => list.setText(e.message));
      await load();
    },
  );
}
module.exports = { entries, createCopy, timeline };
