# Phase D — local decision workspace

D1–D4, 16 December 2026. Predecessor: Phase C commit `199b49b05d3a71c39d0b839c5e0dab7584fd998e`; its 28 deterministic tests were rerun before implementation.

The sample comparison preselects changed, supported sittings. The computed decision leads the result and stays visible during hypothetical replays. Section buttons switch without importing again. The original and revised time and room, dated timetable, selected lab rows, scope warning and evidence links are generated from parsed records. Still-valid rows are expandable. Sample/template CSV downloads, documented schema and a synthetic/no-labs selector remain local. Unsupported section selection explains the coverage gap and blocks export.

The source dialog follows CitationDrawer's close/focus interaction without authenticated queries (`web/src/components/CitationDrawer.tsx:16`). A native modal provides keyboard containment and Escape dismissal; closing returns focus to its trigger. It shows both physical CSV rows with original spelling, changed-cell highlights and explicit inheritance. A print action limits the print view to that selected proof. Supporting lab CSV text is separately reachable from the personal view. Replay retains immutable source data and the original decision; approval and downloads remain blocked in hypothetical states.

The optional SchedulePanel entry lazy-loads the same comparison. This revision's authorized occurrence contract does not carry section metadata. Therefore it uses D3's separate local-file fallback: it copies no campus occurrences and makes no new API requests. It labels synthetic fixtures and explains the limitation. The panel only appears after an authorized schedule response; schedule loading/authorization loss unmounts it. Session abort and principal changes discard its comparison. Closing and reopening also starts blank. The original calendar handler and all campus mutation/authentication contracts remain unchanged. The embedded fallback inherits dashboard controls; the standalone build provides the dedicated responsive styling.

Failed imports preserve the last result with a visible previous-result status and an inert interaction boundary, preventing exports from that result. Input changes invalidate the boundary immediately. Reset clears selected files and comparison. Generation checks discard stale file reads and parsing completions, including after unmount. Calendar object URLs are revoked after their deliberate local download; no personal data is persisted or sent remotely.

## Validation

- `pnpm --dir web delta:test`: 29 tests across eight suites. Includes replay/export binding, unresolved section coverage, previous-result invalidation, and lazy-panel close/reopen plus authorization abort.
- `pnpm --dir web test src/tests/dashboard.test.tsx`: 41 original dashboard tests passed, including the existing calendar path.
- `pnpm --dir web lint`, standalone build and full TypeScript checks passed. The inherited dashboard production build passed with an explicit loopback `VITE_API_BASE_URL=https://127.0.0.1:8443`; a build without the mandatory origin was correctly rejected by its unchanged configuration check.
- Anonymous Chromium production journeys at 1366 px and 390 px, in America/New_York: sample, A → B → A, source open/Escape/focus restoration, replay 60/0/60, reset, review, real calendar download, invalid CSV, previous-result export isolation, reset files. Then reimported reversed original rows: Data Systems evidence followed its actual physical line 4 instead of 2. No browser errors or off-origin requests. No original API server was used by this journey.
- Axe: zero violations for both the workspace and open source dialog at both widths. Document width does not exceed viewport width. Desktop and mobile personal-view captures were inspected. This does not establish complete accessibility conformance.
- Both actual browser downloads independently parsed using `icalendar`: one event, room B3, start 04:30 UTC. No external calendar importer or real calendar was used.

Private reproducible browser harness and captures: `.exam-delta/d-browser.cjs` and `.exam-delta/evidence/phase-d-*`. They are excluded from Git. XERJ definition lookup was attempted, but its local node was unavailable; targeted source inspection was used instead.

No release, deployment, recording or submission was performed. The personal lab import is represented by the explicitly labeled fixture selector; private campus lab projection is deliberately unavailable at this revision. Owner confirmation of original development start remains outstanding before F3. Next: Phase E.
