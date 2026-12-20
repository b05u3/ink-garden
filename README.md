# Ink Garden Premium

[English](#english) · [Français](#français)

## English

### Paid launch, then free (€100 goal)

Ink Garden starts as a one-time paid download on [Payhip](https://payhip.com/b/nDU3C), with no subscription. Once total sales of Ink Garden reach **€100**, the full plugin will become free to download and use. After that, support will be through **optional donations only**. You will not need to donate to download or use any feature.

If you want to share Ink Garden during the paid launch, please share the Payhip page rather than forwarding the ZIP.

### New in Premium

- **Garden Replay:** watch up to 12 of your most active folders grow over the last 7 or 30 days. Playback uses words recorded in that period. Save an SVG frame without folder names, note titles, text, paths, or dates. The image does include aggregate word totals.
- **Folder goals:** open a folder tree to set a word target. It uses the writing activity attributed to the folder’s current notes; once reached, the tree turns gold. Clear the number and save to remove the target.
- **Backup Health:** compare the vault with the selected GitHub branch without uploading, restoring, or recording a baseline. See identical files, pending changes, conflicts, skipped entries, and the branch snapshot. The recovery timeline remains available separately. A health check is not a full restore test.

### The orchard

Each tree represents a folder with direct Markdown notes. Click one to browse its notes. The tree grows with the words tracked across those notes, and subfolders grow their own trees. Drag horizontally to rotate and use the zoom or reset controls. On devices without WebGL 2 the same notes are accessible in a list. No 3D assets are downloaded.

Use the secret garden command for focus sessions, with a longer break every fourth session. Weekly suggestions and guided cleanup are preview features included in the launch version. The latter can append a link or move a note to Archives Ink Garden only after confirmation. Other vault sync tools may propagate these edits. Annual HTML exports include only the selected names.

### Features

- Select an annual recap, see your busiest hours and open your most edited notes. Hourly counts begin with new edits. Month comparisons cover the previous month up to the same day or the full previous month for completed months. Vault sizes use daily Markdown metadata samples. Reading time is an on-demand estimate at 220 words per minute.
- Select a folder tree to browse its notes. The orchard shows up to 16 folders per page. Daily and weekly goals grant XP based on your current goal settings. Pomodoro alternates 25 minutes of focus and five minutes of rest. Start each segment manually.
- Drag the dotted handles to reorder panels or use the arrows in preferences. Choose a theme and optionally open the dashboard at launch. A fenced ink-garden code block with today, week or month on its own line renders a snapshot when Obsidian renders the note.
- Explore notes compares local vocabulary, finds matching text after trimming and normalizing line endings, and lists notes without incoming or outgoing Markdown links. The daily suggestion uses files untouched for 30 days. No links or tags are inserted. On desktop, the optional Ollama button lists models on localhost. A second click submits only the displayed keywords to the selected local model.
- The GitHub timeline shows up to 50 commits at or before the selected date. Restore creates a separate dated folder of supported files at that commit, respecting the current exclusions. It never rewinds the active vault. Check the completion count. An interrupted restore leaves partial copies. Ink Garden excludes its restore and safety folders from transfers. Other sync plugins may have different rules.
- Switch saved destinations in preferences. Switching disables automatic transfers. Optional incoming sync runs on the private backup schedule, only for previously matched, closed Markdown notes that are unchanged locally. A local safety copy is required before replacement. New remote files, conflicts, deletions and binary replacements still require review.
- Generate a README and SVG badge from aggregate totals locally. Optional private scheduled updates write only the two generated files under .ink-garden-stats/ on the selected private branch. Unmanaged edits stop the export. No hosted badge service or public publication is enabled.

An Obsidian plugin for writing analytics and selective GitHub backups. Requires Obsidian 1.11.4 or newer. English is the default. Choose French or Auto in the plugin settings.

### Install and upgrade

Extract the official download ZIP and copy `main.js`, `styles.css` and `manifest.json` into `.obsidian/plugins/ink-garden/` in the vault. Keep data.json in place. Disable and re-enable Ink Garden, or restart Obsidian. The same three files work in a mobile vault. Use the sprout or search for Ink Garden in the command palette.

### Optional import

Open Settings → Ink Garden. When a supported plugin has a local data file, choose **Import from** next to its name. Opening settings checks file availability only. The preview reads the selected local file. Check the items you want and confirm with **Import selection**. Nothing is imported at startup.

- Keep the Rhythm supplies positive daily word changes, note paths, a word goal, week start, accent color and intensity thresholds when available. Existing daily totals are preserved. Missing note details can be filled in when the totals match. Sessions are not inferred.
- Calendar supplies a supported explicit week start and can convert words per dot to three heatmap thresholds at one, two and three times that interval.

The source plugins are never modified. Repeating an import does not add the same day twice.

### Writing

- Select a day to see notes, word additions and sessions. The tracker counts positive word additions in Markdown editors, including pastes. Moves, undo, redo and deleted words do not add words. Earlier daily totals survive the upgrade. Per-note details and active time begin with version 2.0. Paths reflect the name at the time of writing.
- Session time estimates the interval between word additions no more than two minutes apart. A single event adds zero minutes. Sessions split at local midnight.
- Navigate days, weeks and months or choose rolling periods, a calendar year or a custom range of up to ten years. Click a chart bar to drill down. Outside month view the comparison uses the preceding equal number of days. Folder totals use the top-level folder.
- Goals use the current day, week and month. Records, streaks and the growing garden use lifetime totals.
- Use the gear to change goals, the heatmap color and three ascending intensity percentages, or hide and reorder panels. Open the sidebar widget from the command palette.

### GitHub

Keep the plugin source and the destination for your notes separate. Review repository visibility and access before uploading.

1. Desktop can use the installed GitHub CLI. On mobile or desktop you can use a GitHub token with repository contents read/write access. Tokens are saved with Obsidian Secret Storage. Limit access to the intended repositories. Account and repository permissions may restrict creation of new repositories or branches.
2. Select a repository or create a private one. Load branches, then select an existing branch or type a new name to create one from the default branch. Click Use branch. Changing the connection disables automatic backups.
3. Check compares hashes. The status shows observed local file events until the next check. Review & push lets you inspect individual changes. A first push to an empty repository takes one file. Each batch is limited to 500 files and 20 MB.
4. Pull opens an individual comparison for each remote change. The red lines represent local content, green lines the remote version. Keep both writes a separate copy. Replacing a Markdown note requires confirmation. Existing binary attachments can only be copied. To keep the local version, select the file in Review & push and confirm. No automatic deletions or merges occur.
5. For a note, use the Note history command to compare or restore up to 100 recent commits on its current path. A restore changes the local copy. Push separately to publish it.

### Automatic backups

Manual by default. In preferences choose 15 minutes, hourly or daily and apply the settings. Backups run while Obsidian can execute the plugin. The operating system can suspend background apps. A nonempty private branch is required. Only edits to files with a known matching GitHub baseline qualify by default. Including new files is a separate opt-in. Conflicts and remote changes require review. Check initializes baselines for identical files.

Hidden paths and the vault configuration folder are excluded. Enter comma-separated vault-relative paths to exclude more folders or individual files. Optional attachments include common images, PDF, audio and video. Settings apply to manual transfers as well. The local data.json contains daily totals, note paths, session times, repository settings and file hashes. Keep it private.

### Development

Use Node.js 22+ and npm. Run npm ci --legacy-peer-deps, npm run build, then npm test. Source lives in src. The generated main.js bundles browser-compatible dependencies. Tests exercise tracking, date math, simulated mobile rendering, remote head changes, backup eligibility and local restore guards with synthetic data. They do not upload notes.

---

## Français

### Lancement payant, puis gratuit après 100 € de ventes

Ink Garden est disponible en achat unique sur [Payhip](https://payhip.com/b/nDU3C), sans abonnement. Dès que les ventes cumulées auront atteint **100 €**, la version complète deviendra gratuite. Les dons seront alors facultatifs et ne conditionneront l’accès à aucune fonctionnalité.

Pendant le lancement payant, partagez le lien Payhip plutôt que le fichier ZIP.

### Nouveautés Premium

- **Replay du verger :** regardez jusqu’à 12 dossiers parmi les plus actifs grandir sur 7 ou 30 jours. Le replay utilise les mots ajoutés durant la période. Exportez une image SVG sans noms de dossiers, titres, contenu, chemins de notes ni dates. Elle affiche le total de mots.
- **Objectifs par dossier :** ouvrez un arbre pour fixer un objectif en mots. Quand l’activité des notes actuelles du dossier atteint l’objectif, l’arbre devient doré. Effacez le nombre puis enregistrez pour retirer l’objectif.
- **État des sauvegardes :** comparez votre coffre à la branche GitHub choisie sans envoyer de fichier, restaurer de note ni modifier la référence locale. Vérifiez le dernier instantané, les fichiers identiques, les modifications, les conflits et les éléments ignorés. La chronologie de restauration reste accessible séparément. Cette vérification ne remplace pas un essai de restauration.

### Le verger

Chaque dossier contenant directement des notes Markdown a son arbre. Cliquez dessus pour parcourir ses notes. L’arbre grandit avec les mots ajoutés dans ces notes, et les sous-dossiers ont leur propre arbre. Faites glisser horizontalement pour tourner, et utilisez les boutons pour zoomer ou recentrer. Sans WebGL 2, la liste reste accessible. Aucun élément 3D n’est téléchargé.

La commande du jardin secret donne accès aux séances de concentration, avec une pause plus longue après la quatrième séance. Les suggestions hebdomadaires et le rangement guidé sont des fonctions en aperçu. Le rangement ne peut ajouter un lien ou déplacer une note dans le dossier `Archives Ink Garden` qu’après confirmation. D’autres outils de synchronisation peuvent propager ces modifications. Les exports HTML annuels n’incluent que les noms sélectionnés.

### Fonctionnalités

- Consultez le bilan annuel, vos heures les plus actives et les notes les plus modifiées. Les statistiques horaires commencent avec les nouvelles modifications. Les comparaisons opposent le mois en cours au mois précédent jusqu’au même jour, ou deux mois complets. La taille du coffre est estimée chaque jour à partir des métadonnées Markdown. Le temps de lecture est estimé sur demande à 220 mots par minute.
- Parcourez le verger par pages de 16 dossiers. Les objectifs quotidiens et hebdomadaires rapportent de l’XP d’après vos réglages. Le Pomodoro alterne 25 minutes de concentration puis cinq minutes de pause. Vous lancez chaque étape manuellement.
- Réorganisez les panneaux avec les poignées ou les flèches dans les réglages. Choisissez un thème et, si vous le souhaitez, ouvrez le tableau au démarrage. Un bloc de code `ink-garden` contenant `today`, `week` ou `month` affiche un aperçu dans la note.
- L’exploration compare localement le vocabulaire, repère les textes identiques après retrait des espaces aux extrémités et harmonisation des fins de ligne, et liste les notes sans liens Markdown entrants ni sortants. La suggestion du jour utilise les fichiers non modifiés depuis 30 jours. Aucun lien ni tag n’est ajouté. Sur ordinateur, le bouton Ollama facultatif liste les modèles sur `localhost`. Un second clic envoie uniquement les mots-clés affichés au modèle local choisi.
- La chronologie GitHub montre jusqu’à 50 commits antérieurs ou égaux à la date sélectionnée. La restauration crée un dossier daté à part, avec les fichiers pris en charge à ce commit et selon vos exclusions. Elle ne rembobine jamais le coffre actif. Vérifiez le total de fichiers restaurés : une interruption peut laisser une copie partielle. Les dossiers de restauration et de sécurité sont exclus des transferts d’Ink Garden. Les autres plugins peuvent appliquer d’autres règles.
- Changez de destination dans les réglages. Cette action désactive les transferts automatiques. La récupération automatique facultative suit la cadence des sauvegardes privées et ne concerne que les notes Markdown fermées, non modifiées localement et déjà associées à leur version distante. Une copie de sécurité locale précède tout remplacement. Les nouveaux fichiers distants, conflits, suppressions et remplacements binaires restent soumis à vérification.
- Générez localement un README et un badge SVG à partir de statistiques agrégées. Si vous activez leur mise à jour privée, seuls les deux fichiers générés sous `.ink-garden-stats/` sont écrits sur la branche privée sélectionnée. Une modification non gérée arrête l’export. Aucun service de badge hébergé ni aucune publication publique ne sont activés.

Nécessite Obsidian 1.11.4 ou plus récent. L’anglais est la langue par défaut. Choisissez Français ou Auto dans les réglages.

### Installation et mise à jour

Extrayez le ZIP officiel puis copiez `main.js`, `styles.css` et `manifest.json` dans `.obsidian/plugins/ink-garden/` dans votre coffre. Conservez `data.json`. Désactivez puis réactivez Ink Garden, ou redémarrez Obsidian. Les mêmes trois fichiers fonctionnent dans un coffre mobile. Cliquez sur l’icône de pousse ou cherchez Ink Garden dans la palette de commandes.

### Import facultatif

Ouvrez **Réglages → Ink Garden**. Pour un plugin compatible dont le fichier de données a été détecté, choisissez **Importer depuis** à côté de son nom. L’ouverture des réglages ne vérifie que la présence de ce fichier. L’aperçu lit uniquement le fichier local choisi. Sélectionnez les éléments voulus puis confirmez. Rien n’est importé au démarrage.

- **Keep the Rhythm** peut fournir les ajouts quotidiens positifs, les chemins de notes, un objectif en mots, le premier jour de la semaine, la couleur d’accent et les seuils d’intensité. Vos totaux quotidiens sont conservés. Les détails manquants peuvent être complétés si les totaux concordent. Les séances ne sont pas déduites.
- **Calendar** peut transmettre le premier jour de la semaine s’il est renseigné, et convertir les mots par point en trois seuils correspondant à une, deux et trois fois cet intervalle.

Les plugins sources ne sont jamais modifiés. Un nouvel import ne compte pas une journée deux fois.

### Suivi de l’écriture

- Sélectionnez une journée pour voir les notes, les mots ajoutés et les séances. Le compteur retient les ajouts de mots dans l’éditeur Markdown, y compris les collages. Déplacements, annulations, rétablissements et suppressions ne comptent pas comme des ajouts. Les anciens totaux quotidiens sont conservés. Le détail par note et le temps actif existent depuis la version 2.0. Les chemins correspondent au nom de la note au moment de l’écriture.
- Le temps d’une séance est estimé à partir d’ajouts espacés de deux minutes au maximum. Un seul ajout compte pour zéro minute. Les séances sont séparées à minuit, heure locale.
- Naviguez par jour, semaine ou mois, choisissez une période glissante, une année ou une plage personnalisée de dix ans maximum. Cliquez sur une barre pour afficher le détail. Hors de la vue mensuelle, la comparaison porte sur la période précédente de même durée. Les totaux par dossier du rapport utilisent les dossiers de premier niveau.
- Les objectifs portent sur le jour, la semaine et le mois en cours. Les records, les séries et le verger utilisent l’historique complet.
- Ouvrez les réglages pour changer les objectifs, la couleur et les trois seuils d’intensité, ou réordonner les panneaux. Le panneau latéral s’ouvre depuis la palette de commandes.

### GitHub

Gardez le dépôt du code du plugin séparé du dépôt où vous sauvegardez vos notes. Vérifiez la visibilité et les droits d’accès avant un transfert.

1. Sur ordinateur, vous pouvez utiliser GitHub CLI. Sur mobile ou ordinateur, vous pouvez utiliser un jeton GitHub ayant accès en lecture et écriture au contenu des dépôts choisis. Le jeton est conservé dans le stockage sécurisé d’Obsidian. Limitez ses permissions aux dépôts prévus. Les droits du compte peuvent limiter la création de dépôts et de branches.
2. Choisissez un dépôt ou créez-en un privé. Chargez ses branches, puis choisissez-en une ou indiquez un nouveau nom pour partir de la branche par défaut. Confirmez le choix. Changer de connexion désactive les sauvegardes automatiques.
3. La vérification compare les empreintes des fichiers. L’état affiche les événements locaux connus jusqu’à la prochaine vérification. Vérifiez chaque modification avant l’envoi. Le premier envoi dans un dépôt vide se fait avec un seul fichier. Les lots sont limités à 500 fichiers et 20 Mo.
4. La récupération ouvre une comparaison pour chaque modification distante. Le rouge signale le contenu local et le vert le contenu distant. Conserver les deux crée une copie séparée. Le remplacement d’une note Markdown demande confirmation. Une pièce jointe existante ne peut être que copiée. Pour garder la version locale, sélectionnez et confirmez le fichier dans l’écran de vérification avant envoi. Aucune suppression ni fusion automatique n’est effectuée.
5. Pour une note, la commande d’historique permet de comparer ou de restaurer un état parmi les 100 derniers commits de son chemin actuel. Restaurer modifie la copie locale. Envoyez-la séparément si vous souhaitez publier cette modification.

### Sauvegardes automatiques

Elles sont manuelles par défaut. Dans les réglages, choisissez 15 minutes, une heure ou un jour puis appliquez le réglage. Elles s’exécutent quand Obsidian peut utiliser le plugin. Le système peut suspendre les applications en arrière-plan. Une branche privée non vide est nécessaire. Seuls les fichiers dont la version de référence a déjà été établie sur GitHub sont concernés par défaut. L’ajout de nouveaux fichiers est une option séparée. Les conflits et modifications distantes nécessitent une vérification.

Les chemins masqués et le dossier de configuration du coffre sont exclus. Ajoutez d’autres dossiers ou fichiers avec des chemins relatifs séparés par des virgules. Les pièces jointes courantes, PDF, audio et vidéo peuvent être incluses en option. Ces réglages s’appliquent aussi aux transferts manuels. Gardez `data.json` privé : il contient notamment les totaux quotidiens, chemins de notes, horaires de séances, réglages GitHub et empreintes de fichiers.

### Développement

Utilisez Node.js 22 ou plus récent. Lancez `npm ci --legacy-peer-deps`, `npm run build`, puis `npm test`. Le code est dans `src`. Le fichier `main.js` généré embarque les dépendances compatibles avec le navigateur. Les tests utilisent des données fictives et couvrent le suivi, les dates, le rendu mobile simulé, les changements de branche distante, les critères de sauvegarde et les protections de restauration locale. Ils n’envoient aucune note.
