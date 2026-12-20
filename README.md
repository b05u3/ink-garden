# Ink Garden 2.1

A private Obsidian plugin for writing analytics and selective GitHub backups. Requires Obsidian 1.11.4 or newer. English and French are available in preferences.

## Install and upgrade

Copy main.js, styles.css and manifest.json from the private release into .obsidian/plugins/ink-garden/ in the vault. Keep data.json in place. Disable and re-enable Ink Garden, or restart Obsidian. The same three files work in a mobile vault. Use the sprout or search for Ink Garden in the command palette.

## Optional import

Open Settings → Ink Garden. When a supported plugin has a local data file, choose **Import from** next to its name. Opening settings checks file availability only. The preview reads the selected local file. Check the items you want and confirm with **Import selection**. Nothing is imported at startup.

- Keep the Rhythm supplies positive daily word changes, note paths, a word goal, week start, accent color and intensity thresholds when available. Existing daily totals are preserved. Missing note details can be filled in when the totals match. Sessions are not inferred.
- Calendar supplies a supported explicit week start and can convert words per dot to three heatmap thresholds at one, two and three times that interval.

The source plugins are never modified. Repeating an import does not add the same day twice.

## Writing

- Select a day to see notes, word additions and sessions. The tracker counts positive word additions in Markdown editors, including pastes. Moves, undo, redo and deleted words do not add words. Earlier daily totals survive the upgrade. Per-note details and active time begin with version 2.0. Paths reflect the name at the time of writing.
- Session time estimates the interval between word additions no more than two minutes apart. A single event adds zero minutes. Sessions split at local midnight.
- Navigate days, weeks and months or choose rolling periods, a calendar year or a custom range of up to ten years. Click a chart bar to drill down. The comparison uses the preceding equal number of days. Folder totals use the top-level folder.
- Goals use the current day, week and month. Records, streaks and the growing garden use lifetime totals. Hover over plants to see unlock thresholds.
- Use the gear to change goals, the heatmap color and three ascending intensity percentages, or hide and reorder panels. Open the sidebar widget from the command palette.

## GitHub

Keep the plugin source and the destination for your notes separate. Review repository visibility and access before uploading.

1. Desktop can use the installed GitHub CLI. On mobile or desktop you can use a GitHub token with repository contents read/write access. Tokens are saved with Obsidian Secret Storage. Limit access to the intended repositories. Account and repository permissions may restrict creation of new repositories or branches.
2. Select a repository or create a private one. Load branches, then select an existing branch or type a new name to create one from the default branch. Click Use branch. Changing the connection disables automatic backups.
3. Check compares hashes. The status shows observed local file events until the next check. Review & push lets you inspect individual changes. A first push to an empty repository takes one file. Each batch is limited to 500 files and 20 MB.
4. Pull opens an individual comparison for each remote change. The red lines represent local content, green lines the remote version. Keep both writes a separate copy. Replacing a Markdown note requires confirmation. Existing binary attachments can only be copied. To keep the local version, select the file in Review & push and confirm. No automatic deletions or merges occur.
5. For a note, use the Note history command to compare or restore up to 100 recent commits on its current path. A restore changes the local copy. Push separately to publish it.

## Automatic backups

Manual by default. In preferences choose 15 minutes, hourly or daily and apply the settings. Backups run while Obsidian can execute the plugin. The operating system can suspend background apps. A nonempty private branch is required. Only edits to files with a known matching GitHub baseline qualify by default. Including new files is a separate opt-in. Conflicts and remote changes require review. Check initializes baselines for identical files.

Hidden paths and the vault configuration folder are excluded. Enter comma-separated vault-relative paths to exclude more folders or individual files. Optional attachments include common images, PDF, audio and video. Settings apply to manual transfers as well. The local data.json contains daily totals, note paths, session times, repository settings and file hashes. Keep it private.

## Development

Use Node.js 22+ and npm. Run npm ci --legacy-peer-deps, npm run build, then npm test. Source lives in src. The generated main.js bundles browser-compatible dependencies. Tests exercise tracking, date math, simulated mobile rendering, remote head changes, backup eligibility and local restore guards with synthetic data. They do not upload notes.
