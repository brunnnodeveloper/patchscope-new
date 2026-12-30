# PatchScope fork maintenance report

The fork started at `376d2c86` with 384 passing tests. It had no divergent commits. The update incorporates 18 upstream commits through [b2fb9262](https://github.com/brunnojob/patchscope/commit/b2fb926235d79da30a5d9a0d5220f86eab425285), including rule refinements, shared checklist formatting, terminal checks and a Bitbucket Pipelines example.

## Changes specific to this fork

| Area | Previous behavior | Result |
| --- | --- | --- |
| Review checklist | Rebuilding cards discarded checked items. | Checks survive search and filter changes. Copying a group or item preserves its completion state. |
| Privacy | Check marks existed only in rendered controls. | State stays in memory and resets on a new review, an error or Clear. Full reports and share links remain unchanged. |
| Filtering | Every matching row built and lowercased a search string even for an empty query. | Empty and whitespace-only searches skip text processing after severity and rule checks. |
| Offline use | A failed cache write could replace a fresh response with stale content. | Successful network responses survive storage failures. Cached assets remain available when the network fails. |
| CLI watch | A rejected review could leave a watcher keeping Node alive. | Fatal errors close the watcher and cancel pending timers. Recoverable scan errors remain handled by the CLI. |

## Verification

Run `npm run build`, `npm test` and `npm run test:package`. On Linux with Node 24.22.3 all 403 tests passed, including four new lifecycle and offline tests. The existing Workbench integration test now covers checking, filtering, copying, unchecking and starting over.

Chromium checks at 375 and 1366 pixels covered all three examples, filtering, retained check marks, file selection, Markdown, JSON and SARIF downloads and clearing the review. Neither viewport showed page overflow or JavaScript errors. Cache failures were simulated in Node. Other browsers and operating systems were not tested locally.
