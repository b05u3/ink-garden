# Ink Garden

[English](#english) · [Français](#français) · [Guide pratique](#guide-pratique) · [MIT](LICENSE)

## English

Grow a 3D orchard as you write, track your progress, and back up selected notes to GitHub.

Free and open source under the [MIT license](LICENSE). [Download the latest release](https://github.com/b05u3/ink-garden/releases/latest).

### New in 3.4.0

**Today** opens with your word goal, the last seven days, a focus timer and your orchard. Select a day to see what you wrote or a recent note to continue in its existing tab. **Dashboard** keeps the full calendar, analytics, custom panel layout and GitHub tools. Choose your opening view in preferences and hide recent titles when sharing your screen.

- Use **Start or pause focus timer** from the command palette while writing. The session count excludes pauses and breaks. The sidebar also has timer controls.
- **Continue recent writing** looks at up to seven days of tracked paths without reading note contents. Within each day it favors the current session’s last edited note, then the largest word additions.
- Scheduled backups skip individual files over 20 MiB. Files beyond the batch limits wait for another scan. Backup Health reports ambiguous case or Unicode spellings so they can be resolved manually.

### Highlights

- **Garden Replay:** watch up to 12 of your most active folders grow over the last 7 or 30 days. Playback uses words recorded in that period. Save an SVG frame without folder names, note titles, text, paths, or dates. The image does include aggregate word totals.
- **Folder goals:** open a folder tree to set a word target. It uses the writing activity attributed to the folder’s current notes; once reached, the tree turns gold. Clear the number and save to remove the target.
- **Backup Health:** compare the vault with the selected GitHub branch without uploading, restoring, or recording a baseline. See identical files, pending changes, conflicts, skipped entries, and the branch snapshot. The recovery timeline remains available separately. A health check is not a full restore test.

### The orchard

Each folder starts with a visible tree. At 500 tracked words it has grown halfway from its starting size to its limiting size. At 2,000 it has grown 80% of that distance. Growth continues gradually. Reaching a folder goal turns the tree gold. Renaming or moving a note can change the total because the orchard matches historical additions to current file paths. The replay uses the paths recorded at the time.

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

From the latest release, download and copy `main.js`, `styles.css` and `manifest.json` into `.obsidian/plugins/ink-garden/` in the vault. Keep data.json in place. Disable and re-enable Ink Garden, or restart Obsidian. The same three files work in a mobile vault. Use the sprout or search for Ink Garden in the command palette.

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

Use Node.js 22+ and npm. Run npm ci, npm run build, then npm test. Source lives in src. The generated main.js bundles browser-compatible dependencies. Tests exercise tracking, date math, simulated mobile rendering, remote head changes, backup eligibility and local restore guards with synthetic data. They do not upload notes.

---

## Français

La version complète est gratuite et distribuée sous [licence MIT](LICENSE). [Télécharger la dernière version](https://github.com/b05u3/ink-garden/releases/latest) · [Guide pratique](#guide-pratique)

### Nouveautés de la version 3.4.0

**Aujourd’hui** réunit ton objectif, les sept derniers jours, le minuteur et ton verger. Sélectionne un jour pour retrouver tes séances ou une note récente pour reprendre la rédaction dans son onglet. Le **Tableau de bord** conserve le calendrier, les statistiques, la disposition de tes panneaux et les outils GitHub. Tu peux choisir ta vue de démarrage et masquer les titres récents dans les préférences.

- La commande **Démarrer ou suspendre le minuteur** est accessible pendant la rédaction. Le compteur de séance exclut les pauses. Le minuteur est aussi disponible dans le panneau latéral.
- **Reprendre une note récente** se base sur les chemins des sept derniers jours sans lire le contenu. Pour chaque jour, la dernière note modifiée pendant la session passe en premier, puis les notes avec le plus de mots ajoutés.
- Les sauvegardes planifiées ignorent les fichiers de plus de 20 Mio et reportent le surplus au prochain passage. L’état des sauvegardes signale les chemins ambigus liés à la casse ou à la normalisation Unicode.

### Points forts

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

Dans la dernière publication GitHub, téléchargez puis copiez `main.js`, `styles.css` et `manifest.json` dans `.obsidian/plugins/ink-garden/` dans votre coffre. Conservez `data.json`. Désactivez puis réactivez Ink Garden, ou redémarrez Obsidian. Les mêmes trois fichiers fonctionnent dans un coffre mobile. Cliquez sur l’icône de pousse ou cherchez Ink Garden dans la palette de commandes.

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

Les bibliothèques intégrées conservent leurs mentions de licence dans `main.js`. Le code d’Ink Garden est sous [licence MIT](LICENSE).

Utilisez Node.js 22 ou plus récent. Lancez `npm ci`, `npm run build`, puis `npm test`. Le code est dans `src`. Le fichier `main.js` généré embarque les dépendances compatibles avec le navigateur. Les tests utilisent des données fictives et couvrent le suivi, les dates, le rendu mobile simulé, les changements de branche distante, les critères de sauvegarde et les protections de restauration locale. Ils n’envoient aucune note.

## Guide pratique

[Installer](#installer-le-plugin) · [Faire pousser les arbres](#faire-pousser-les-arbres) · [Lire les chiffres](#lire-les-chiffres) · [Écrire](#écrire-en-session) · [Explorer](#retrouver-et-ranger-ses-notes) · [Sauvegarder](#première-sauvegarde) · [Dépannage](#dépannage)

### Installer le plugin

**Depuis Obsidian**, une fois Ink Garden référencé dans le catalogue, ouvrez **Paramètres → Extensions communautaires → Parcourir**. Recherchez **Ink Garden** de **b05u3**. Cliquez sur **Installer**, puis sur **Activer**. Si la fiche n’est pas encore visible, utilisez l’installation manuelle.

**Installation manuelle sur ordinateur ou mobile**

1. Vérifiez que vous utilisez Obsidian **1.11.4 ou plus récent**. Dans le coffre choisi, repérez le dossier de configuration, habituellement `.obsidian`. Activez l’affichage des fichiers cachés si nécessaire.
2. Ouvrez la [dernière version GitHub](https://github.com/b05u3/ink-garden/releases/latest). Dans **Assets**, récupérez les trois fichiers ci-dessous. Les archives *Source code* servent au développement.
3. Créez le dossier `plugins/ink-garden` sous le dossier de configuration et copiez les trois fichiers directement dedans. Sur mobile, vérifiez que le transfert a inclus les dossiers cachés.
4. Redémarrez Obsidian. Dans les paramètres des extensions communautaires, autorisez les extensions si vous faites confiance à leur code, puis activez **Ink Garden** dans ce coffre.
5. Ouvrez la palette de commandes et tapez **Ink Garden**. Pour passer de l’anglais au français, ouvrez **Settings → Ink Garden** et choisissez **Français**.

```text
Mon coffre/
└── .obsidian/
    └── plugins/
        └── ink-garden/
            ├── main.js
            ├── manifest.json
            └── styles.css
```

Pour une mise à jour manuelle, désactivez l’extension, sauvegardez son dossier en lieu sûr et remplacez uniquement les trois fichiers de la même version. Conservez `data.json`, puis réactivez l’extension. Avant toute désinstallation, gardez une copie privée de ce fichier si vous voulez retrouver vos statistiques.

### Faire pousser les arbres

**Un arbre représente un dossier contenant directement au moins une note Markdown.** Créez par exemple `Roman/Plan.md` et `Roman/Chapitre 1.md`. Ces deux notes alimentent l’arbre **Roman**. Une note `Roman/Recherches/Cartes.md` alimente un autre arbre, **Roman/Recherches**. Les notes à la racine du coffre sont regroupées sous `/`.

Ajoutez 300 mots au plan puis 200 au chapitre. L’arbre **Roman** cumule 500 mots, même si les ajouts ont eu lieu à des dates différentes. Supprimer ensuite un paragraphe conserve les ajouts enregistrés. Terminer un Pomodoro sans écrire donne une fleur au minuteur et laisse le compteur de l’arbre inchangé.

| Mots enregistrés dans le dossier | Progression entre taille initiale et limite | Facteur de taille |
|---:|---:|---:|
| 0 | 0 % | 0,580 |
| 100 | 16,7 % | 0,667 |
| 500 | 50 % | 0,840 |
| 1 500 | 75 % | 0,970 |
| 2 000 | 80 % | 0,996 |
| 4 500 | 90 % | 1,048 |
| 9 500 | 95 % | 1,074 |

La [formule du rendu](src/orchard.js) est `0.58 + 0.52 × mots / (mots + 500)`. Les premiers ajouts sont les plus visibles. La taille se rapproche de 1,10 sans seuil final. Un arbre existe déjà à zéro mot. Le chemin du dossier détermine sa silhouette. La prairie et les feuillus changent de palette en décembre, mars, juin et septembre selon la date de l’appareil.

**Pour obtenir un arbre doré**, cliquez sur l’arbre, renseignez **Objectif en mots** puis **Enregistrer l’objectif**. Choisissez un entier entre 1 et 10 000 000. La couleur dorée indique que le cumul atteint ou dépasse la cible. Videz le champ et enregistrez pour retirer la cible. L’objectif change la couleur, sans modifier la courbe de croissance.

**Pour retrouver une note**, glissez horizontalement pour tourner, utilisez **−** et **+** pour zoomer et **⌂** pour recentrer. Sélectionnez un arbre puis le titre de la note. La liste **Dossiers de cette vue** permet aussi de naviguer au clavier et prend le relais sans WebGL 2. Les pages affichent jusqu’à 16 dossiers, racine en tête puis par chemin alphabétique.

> L’activité reste liée au chemin utilisé au moment de l’écriture. Le verger additionne les ajouts des notes qui existent encore à ce chemin. Déplacer, renommer, archiver ou supprimer une note peut donc réduire le cumul visible d’un arbre. Les anciens jours restent comptés dans le calendrier. Réutiliser un chemin peut rattacher un ancien historique à une nouvelle note.

### Verger, replay ou calendrier ?

| Vue | Question à laquelle elle répond | Périmètre |
|---|---|---|
| Jardin | Quels dossiers ai-je le plus nourris ? | Historique des chemins actuels, toutes périodes confondues |
| Replay du verger | Comment mon activité s’est-elle répartie récemment ? | 7 ou 30 derniers jours, aujourd’hui compris, chemins enregistrés à l’époque |
| Calendrier | Quand ai-je écrit et dans quelles notes ? | Période sélectionnée et détail par jour |

Dans **Replay du verger**, choisissez la durée, lancez **Lire**, mettez en pause ou déplacez le curseur. Les 12 dossiers les plus actifs au maximum sont dessinés. Le total inclut aussi les autres dossiers suivis. **Enregistrer l’image** enregistre l’étape visible en SVG fixe. Le nombre de mots reste visible. Aucun titre, chemin, texte de note ou date ne figure dans cette image.

### Lire les chiffres

Pour rester sur le mois en cours, choisissez **Ce mois-ci** dans le tableau principal. Le widget latéral commence sur la semaine. Cliquez sur une journée pour consulter ses séances et ses notes. Les données plus anciennes peuvent manquer de détails par note ou par heure.

- **Ajouts** — l’éditeur compte la hausse du nombre de mots autour d’un changement. Remplacer deux mots par cinq peut ajouter trois mots. Coller du texte compte aussi. Les suppressions seules, les déplacements reconnus, Annuler et Rétablir ne rapportent aucun mot supplémentaire. Une annulation ne retire pas les ajouts déjà comptés.
- **Historique initial** — ouvrir un coffre de 1 000 notes ne reconstitue pas les dates de rédaction. Utilisez l’import facultatif depuis les réglages si une source compatible existe. Seuls les détails attribués à des chemins peuvent nourrir les arbres.
- **Temps actif** — des ajouts à 9 h 00, 9 h 01 et 9 h 03 représentent trois minutes. Le suivant à 9 h 06 commence une nouvelle séance. Un événement isolé vaut zéro minute. Les séances sont séparées à minuit local.
- **Série** — un mot suffit à rendre un jour actif. Si vous avez écrit hier, vous gardez votre série pendant la journée en cours. Un jour entier sans ajout coupe la série.
- **Dossiers** — le panneau statistique regroupe par dossier de premier niveau. Le verger distingue chaque sous-dossier. **Non attribués** désigne les mots sans détail de chemin.

Avec la cible de 500 mots par jour, les seuils initiaux de 25 %, 50 % et 100 % donnent ces intensités.

| Mots du jour | 0 | 1–124 | 125–249 | 250–499 | 500 et plus |
|---|---|---|---|---|---|
| Calendrier | Inactif | Clair | Moyen | Soutenu | Maximum |

Dans les préférences, saisissez trois pourcentages positifs croissants séparés par des virgules. La couleur et les seuils s’appliquent aussi aux jours passés.

**XP et niveaux.** Chaque mot vaut 1 XP. Chaque jour réussi ajoute 100 XP, chaque semaine réussie 500 XP. L’objectif mensuel et les objectifs de dossier servent de repères. Vous commencez au niveau 1 et progressez d’un niveau par tranche complète de 1 000 XP. Avec les cibles initiales, cinq jours à 500 mots dans une même semaine donnent 2 500 + 500 + 500 = **3 500 XP, niveau 4**. Les bonus sont recalculés d’après les objectifs et le début de semaine actuels.

### Écrire en session

Ouvrez **Jardin secret** dans la palette. Quand le minuteur est à l’arrêt, **Durées en minutes** permet de choisir trois entiers de 1 à 180. Les durées initiales sont de 25 minutes de concentration, 5 minutes de respiration et 15 minutes de grande pause.

1. Cliquez sur **Démarrer** puis travaillez dans une note. Le panneau Pomodoro et le jardin secret partagent la même horloge.
2. Utilisez **Suspendre** et **Reprendre** si besoin. **Recommencer** réinitialise la phase.
3. Une concentration terminée donne une fleur. Lancez la pause ou choisissez **Passer la pause**.
4. La quatrième concentration terminée donne accès à la grande pause. Démarrez ensuite le cycle suivant.

Pour intégrer les statistiques à votre note quotidienne, collez ce bloc entier et passez en mode lecture.

````markdown
```ink-garden
today
```
````

Utilisez `week` ou `month` à la place de `today` pour la semaine ou le mois en cours. L’aperçu est calculé au rendu de la note, indépendamment de la date dans son titre.

### Retrouver et ranger ses notes

**Explorer les notes** recherche les textes proches, doublons et notes sans liens. L’analyse se fait localement. Les propositions restent à examiner. La suggestion du jour puise parmi les notes sans modification depuis plus de 30 jours.

**Reprendre là où j’en étais** sélectionne jusqu’à trois notes dont la dernière modification remonte à au moins sept jours. Le classement tient compte des tâches ouvertes, de l’ancienneté et du vocabulaire partagé avec jusqu’à 40 notes récentes. La semaine aide à départager les ex æquo.

**Ranger en 10 min** propose jusqu’à dix rapprochements. Lisez les deux aperçus et ouvrez les originaux si un extrait est tronqué. **Relier** ajoute après confirmation un lien à la fin de la note de gauche. **Archiver** déplace après confirmation cette note sous `Archives Ink Garden/` en conservant son chemin relatif. **Passer** continue sans modification. **Ignorer jusqu’à modification** masque cette proposition tant que les contenus restent identiques. Une destination déjà occupée bloque l’archivage.

**Bilan annuel** se trouve dans **Records**. Vérifiez l’année affichée, qui dépend du début de la période choisie. Les sujets utilisent les tags actuels et les projets correspondent aux dossiers. Dépliez **Choisir les noms à révéler**, cochez seulement ce que vous souhaitez montrer et relisez l’aperçu avant de copier ou d’exporter le HTML.

### Première sauvegarde

**Choisissez un dépôt privé dédié à vos notes.** Le dépôt public du code d’Ink Garden ne convient pas à vos données. Vérifiez la visibilité, les collaborateurs et la branche de destination avant chaque premier envoi.

1. Lancez **Gérer GitHub**. Sur ordinateur, utilisez GitHub CLI déjà installé ou sa connexion par navigateur. Sur mobile ou ordinateur, vous pouvez utiliser un jeton limité au dépôt voulu avec accès en lecture et écriture au contenu.
2. Vérifiez le compte. Sélectionnez le dépôt ou créez un dépôt privé. Cliquez sur **Charger les branches**, sélectionnez une branche puis **Utiliser cette branche**.
3. Dans les réglages, indiquez les exclusions relatives au coffre, par exemple `Personnel, Projets/Privé, Journal.md`. Appliquez la configuration. Les exclusions ne retirent pas les versions déjà publiées.
4. Commencez par une note fictive. Ouvrez **État des sauvegardes** pour comparer sans envoyer, remplacer ni modifier la référence locale. **Vérifier** peut établir les références des fichiers identiques.
5. Lancez **Envoyer la note** ou **Vérifier et envoyer**. Relisez les chemins sélectionnés, saisissez le message de commit et confirmez les remplacements éventuels. Contrôlez le résultat dans la branche choisie.
6. Testez la récupération d’une copie depuis **Chronologie** avant d’activer une programmation. La présence de fichiers identiques ne garantit pas la restauration de tout le coffre.

| Besoin | Outil | Effet |
|---|---|---|
| Diagnostiquer les écarts | État des sauvegardes | Comparaison en lecture seule, y compris conflits et fichiers ignorés |
| Examiner une version distante | Récupérer depuis GitHub | Rouge pour le contenu local, vert pour GitHub. **Garder les deux** crée une copie |
| Retrouver une version de la note ouverte | Historique de la note | Jusqu’à 100 commits sur le chemin courant. Restaurer peut remplacer la version locale |
| Consulter une sauvegarde à une date donnée | Chronologie | Jusqu’à 50 commits. Les copies vont dans un dossier `Ink Garden Restore …` distinct |

Les copies de sécurité avant récupération automatique sont placées dans `Ink Garden Safety …`. Les autres outils de synchronisation peuvent avoir leurs propres règles. Gardez une sauvegarde indépendante du coffre et de sa configuration.

### Confidentialité et accès

- La liste des fichiers Markdown sert au verger et aux statistiques. Les fonctions d’exploration lisent localement le contenu nécessaire à leur analyse.
- **Copier** écrit le rapport demandé dans le presse-papiers. Ink Garden ne lit pas son contenu.
- Sur ordinateur, l’intégration GitHub CLI vérifie l’existence du programme Windows avec `fs.existsSync` puis lance `gh` via `child_process.spawn`. La méthode par jeton utilise les requêtes GitHub d’Obsidian.
- Le stockage secret d’Obsidian conserve le jeton. Gardez `data.json` hors des rapports de bugs. Les chemins et horaires qu’il contient peuvent être personnels.
- Le verger fonctionne hors ligne. Les sauvegardes GitHub et la demande de tags à Ollama sont facultatives.

### Dépannage

| Problème | À vérifier |
|---|---|
| Plugin absent | Coffre actif, version minimale, extensions autorisées et absence de double dossier `ink-garden/ink-garden` |
| Jardin masqué | **Préférences → Disposition → Jardin** puis présence d’au moins une note Markdown |
| Rendu 3D indisponible | Utilisez **Dossiers de cette vue**. Vérifiez WebGL 2 sur l’appareil |
| Ancienne note, petit arbre | Vérifiez les ajouts depuis l’installation, les données importées et les changements de chemin |
| Bouton d’import absent | L’extension source doit posséder un fichier local compatible dans ce coffre |
| Sauvegarde en attente | Branche privée initialisée, droits, exclusions, fréquence appliquée et application en cours d’exécution |
| Comparaison périmée | Relancez la vérification si un fichier ou la branche a changé |

Pour signaler un problème, utilisez les [tickets du dépôt](https://github.com/b05u3/ink-garden/issues) avec les versions du plugin et d’Obsidian et un exemple fictif. Retirez les noms de notes, chemins personnels et identifiants avant tout partage.
