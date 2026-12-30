# Ink Garden roadmap

## 3.4.0

- Today shows the daily goal, seven local days, recent writing, focus controls and the orchard. The full Dashboard retains panel order and visibility. The default view and recent-note visibility are configurable.
- The timer counts additions only during active focus. Continuing a note reuses its open tab. No second note history is stored.
- Scheduled backups skip individual files above 20 MiB and defer excess files. Scans flag paths that collide after NFC normalization and lowercase conversion. Writing trend bars support keyboard activation.
- The read-only branch and pull request workflow runs separately from the manual release workflow. The release job checks the committed bundle and attests the three Obsidian files.

## Verification and next work

The 3.3.1 baseline reproduced byte for byte with 21 passing tests. The 3.4.0 build passed 30 tests using synthetic data and mocked network calls. Before the next release, repeat the build and suite in AGENTS.md.

1. Exercise real Obsidian desktop and mobile layouts against disposable test vaults, including keyboard navigation, viewport rotation and WebGL loss.
2. Profile large folder histories and scene rebuilds during writing. Preserve the list fallback and GPU cleanup.
3. Test recovery from invalid saved timer settings and interrupted saves without discarding history.
