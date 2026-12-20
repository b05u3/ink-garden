# Ink Garden Free

Grow a 3D orchard as you write in Obsidian. Each tree opens a Markdown note, and its size reflects word additions tracked by the plugin.

## Included

- Local 3D orchard with seasonal colors, folder filters and a clickable note list. When WebGL 2 is unavailable, the note list still works.
- Writing calendar, basic counts, writing goals, streaks and a sidebar view.
- English and French.

Ink Garden Free needs no account, network access or payment. It stores writing activity and settings locally. The free edition does not ship GitHub sync and recovery, Ollama, the focus timer, note cleanup or advanced reports.

The full edition has a separate launch plan: paid until €100 in total Ink Garden sales, then free with optional donations.

## Installation

Requires Obsidian 1.11.4 or newer. From a release or a local build, copy `main.js`, `manifest.json` and `styles.css` to `.obsidian/plugins/ink-garden-free/` in your vault. Enable **Ink Garden Free** under **Community plugins** and open the sprout icon.

The full edition and Free have different plugin IDs and separate settings. Free does not automatically import data from the full edition. To avoid tracking writes twice, enable only the edition you want to use in that vault.

## Development

Use Node.js 22 or later. Run `npm ci`, then `npm test` (which builds and tests the production bundle). Run `npm run build` to regenerate the release bundle. Three.js is bundled with its license notice.

## License

This standalone Free edition is available under the [MIT License](LICENSE). That license does not apply to the separately distributed full edition. Bundled third-party notices are included in the release build.
