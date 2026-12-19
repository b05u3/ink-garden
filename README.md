# Ink Garden

Ink Garden is a desktop Obsidian plugin that tracks daily writing and lets you push selected Markdown notes to GitHub.

## Install

Copy only `main.js`, `manifest.json`, and `styles.css` to `.obsidian/plugins/ink-garden/` inside your vault. Restart Obsidian and enable Ink Garden in Community plugins. Keep your development checkout outside the vault.

## Use

- Open the sprout icon to see this month. Use the arrows to browse earlier months or weeks. The menu also offers the last 12 months and individual years.
- Set your word goal in plugin settings. The default is 500. Pasted words count and deletions do not reduce the total. If Keep the Rhythm is installed, Ink Garden estimates past activity from positive word changes on first launch.
- For GitHub backups, install [GitHub CLI](https://cli.github.com/) and use **Connect GitHub**. Choose a writable repository or create a private one. Browser approval may be needed for a new sign-in.
- Choose **Review & push**, select notes, and confirm the commit. The destination is the default branch. Updates replace whole files at the same path. Renaming or deleting local notes leaves the old remote files in place. Attachments and hidden folders are excluded.

The plugin repository is separate from the destination for your notes. Keep the local `data.json` private. It contains activity and repository preferences.

## Development

Edit the root plugin files directly. No build step or npm dependencies are needed. Run the offline checks from the checkout with Node.js.

```sh
node --check main.js
node tests/calendar.cjs
node tests/render.cjs
node tests/test.cjs
```

After testing, copy the three plugin files into the installed plugin folder and reload Ink Garden. Leave the existing `data.json` in place.
