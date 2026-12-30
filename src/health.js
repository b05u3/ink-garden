const { fmt } = require("./core");
const { locale } = require("./locale");
const { button, dialog, t } = require("./ui");
const { scan } = require("./sync");

function summarizeHealth(state, last) {
  const count = { matched: state.matched, new: 0, local: 0, remote: 0, conflict: 0, deleted: 0, oversize: 0, ambiguous: state.ambiguous || 0, unsupported: state.unsupported };
  for (const row of state.rows) {
    if (row.sha === "oversize") count.oversize++;
    else if (Object.hasOwn(count, row.kind)) count[row.kind]++;
  }
  const eligible = count.matched + count.new + count.local + count.remote + count.conflict + count.deleted + count.oversize + count.unsupported + count.ambiguous;
  return {
    count,
    eligible,
    head: state.target.head || null,
    private: state.target.visibility === "private",
    last: last?.repo === state.target.repo && last?.branch === state.target.branch ? last.time : null,
  };
}

function backupHealth(p) {
  return dialog(p, t("Backup Health", "État des sauvegardes"), async (el) => {
    el.createDiv({ cls: "ig-desc", text: t("Read-only comparison with the selected GitHub branch. This does not upload, restore, or change any files.", "Comparaison en lecture seule avec la branche GitHub choisie. Aucun fichier n’est envoyé, restauré ou modifié.") });
    if (!p.data.repo) {
      button(el, t("Connect GitHub", "Connecter GitHub"), () => require("./settings").account(p));
      return;
    }
    const panel = el.createDiv("ig-panel");
    async function check() {
      panel.empty();
      panel.createDiv({ text: t("Checking the selected branch…", "Vérification de la branche…") });
      try {
        const state = await p.lock(() => scan(p, { record: false }));
        const h = summarizeHealth(state, p.data.last);
        panel.empty();
        panel.createEl("h4", { text: state.target.repo + " / " + state.target.branch });
        panel.createDiv({ text: h.head ? t("Snapshot ", "Instantané ") + h.head.slice(0, 10) : t("No snapshot yet", "Pas encore d’instantané") });
        panel.createDiv({ text: t("Compared on ", "Comparé le ") + new Date().toLocaleString(locale()) });
        if (!h.private) panel.createDiv({ cls: "ig-desc", text: t("This branch is not in a private repository.", "Cette branche n’est pas dans un dépôt privé.") });
        if (h.last) panel.createDiv({ text: t("Last push from this device: ", "Dernier envoi depuis cet appareil : ") + new Date(h.last).toLocaleString(locale()) });
        if (!h.eligible) panel.createDiv({ text: t("Nothing matched your backup filters.", "Aucun fichier ne correspond aux filtres de sauvegarde.") });
        for (const [label, value] of [
          [t("Identical files", "Fichiers identiques"), h.count.matched],
          [t("New local files", "Nouveaux fichiers locaux"), h.count.new],
          [t("Local edits", "Modifications locales"), h.count.local],
          [t("Remote changes or remote-only files", "Modifications ou fichiers présents uniquement sur GitHub"), h.count.remote],
          [t("Conflicts", "Conflits"), h.count.conflict],
          [t("Missing from GitHub after backup", "Absents de GitHub après sauvegarde"), h.count.deleted],
          [t("Over the size limit", "Au-delà de la taille autorisée"), h.count.oversize],
          [t("Ambiguous paths skipped", "Chemins ambigus ignorés"), h.count.ambiguous],
          [t("Unsupported remote entries", "Entrées distantes non prises en charge"), h.count.unsupported],
        ]) {
          const line = panel.createDiv("ig-row");
          line.createSpan({ text: label, cls: "ig-desc" });
          line.createEl("strong", { text: fmt(value) });
        }
        panel.createDiv({ cls: "ig-desc", text: t("Matching files are not proof of a complete backup. Exclusions and unsupported files are not restorable from this check.", "Les fichiers identiques ne prouvent pas que la sauvegarde est complète. Cette vérification ne valide pas les exclusions ni les fichiers non pris en charge.") });
        if (h.head) button(panel, t("Explore recovery timeline", "Explorer la chronologie de restauration"), () => require("./timeline").timeline(p));
      } catch (e) {
        panel.empty();
        panel.createDiv({ text: t("Comparison failed: ", "Échec de la comparaison : ") + e.message });
      }
    }
    button(el, t("Check again", "Vérifier à nouveau"), check);
    await check();
  });
}

module.exports = { summarizeHealth, backupHealth };
