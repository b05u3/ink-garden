# Ink Garden maintenance

Use b05u3/ink-garden as the canonical MIT project. Start with ROADMAP.md, git status and git log. Work on a dedicated branch and preserve unrelated edits. Agree on the next plugin change with the maintainer. Never recreate the retired standalone repository. Get explicit approval before pushing, publishing, changing visibility, installing Obsidian or touching Payhip. Never force-push.

## Boundaries

- Use synthetic notes, in-memory vaults and mock network calls only. Never inspect real vaults, private notes, tokens, CLI sessions or backup repositories. Keep data.json out of Git.
- Preserve Obsidian 1.11.4+, mobile support, English by default, French and Auto. Use t(en, fr) and locale formatting. Keep the existing visual style, keyboard access and list fallback without WebGL 2.
- Keep desktop-only imports behind platform checks. Keep note discovery local. Ollama is desktop-only and sends previewed keywords after explicit action. Never add telemetry.
- Preserve opt-in transfers, exclusions, private destination pinning, preview and expected-head checks, conflict handling and copy-before-replace. Simulate failures and revocation as well as successful transfers.

## Code map

- src/index.js wires Obsidian, CodeMirror transactions, timers and serialized saves. core.js counts positive additions, local dates and sessions. data.days stores totals, activity stores files, hours and sessions by day. Older totals can lack details. Preserve unknown fields and never infer missing history.
- dashboard.js and insights.js render analytics. garden.js groups current note paths by direct parent and applies folderTargets. orchard.js uses Three.js on demand with disposal. replay.js uses historical paths. focus.js handles timers.
- settings.js, locale.js and ui.js own preferences and language. import.js previews Keep the Rhythm and Calendar before merging. explore.js handles local discovery and optional Ollama. revisit.js handles reviewed note edits.
- api.js handles GitHub CLI or Obsidian Secret Storage, transport and blob IDs. sync.js compares data.bases by repository ID, branch and path. health.js scans without recording. timeline.js creates separate copies. report.js generates aggregate exports.

## Verification

Use Node 22+ and npm in the repository root. Run these commands in order.

```sh
npm ci
npm run build
npm test
git diff --check
git status --short
```

The manual release job uses Node 22 and npm ci --ignore-scripts. Do not trigger it to test a branch. Add regression tests under tests/*.cjs using node:test. Run the relevant files first, then the suite. tests/render.cjs uses the built bundle and happy-dom. Simulated rendering cannot verify a real GPU or phone.

Edit src and styles.css. Never hand-edit tracked main.js. Rebuild with build.cjs and include the generated bundle for runtime changes. Keep manifest.json, package.json, package-lock.json and versions.json consistent. Do not bump versions for maintenance research. Record decisions and outstanding checks in ROADMAP.md.
