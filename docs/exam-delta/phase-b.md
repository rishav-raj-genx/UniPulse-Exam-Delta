# Phase B — correction with evidence

Completed B1–B4 on 16 December 2026 against UniPulse baseline `d2a40cb012649c47cb01215a88f97a5fa7df54d4`. The existing checkout is at the workspace root, as recorded by Phase A; historical UniPulse prompts remain in `docs/UNIPULSE_PROMPTS.md`.

The standalone entry now loads the synthetic notices or two local UTF-8 CSVs through the same parser. Downloadable fixtures include notices, a corrected source, labs and a blank template. Expand a circular to inspect original row syntax and decoded field text, normalized values and physical line ranges. The SHA-256 identifies original bytes; it does not authenticate an issuer.

`compareNotices` is pure: dataset, term, branch, semester, section scope, exam ID and sitting identify a record. An omitted patch sitting is resolved only against one unique exact exam/cohort context. Paper code, title, date, time and room are mutable. Patch omissions inherit; full-snapshot absences stay withheld. Prior-value mismatches, wrong base IDs, non-increasing revisions, inconsistent weekdays, ambiguous sittings, changed cohort scopes and conflicting duplicates never become verified changes. Equivalent duplicates preserve each supporting source row.

Students can review or skip supported suggestions. Withheld records have no approval override and stay out of `reviewedSnapshot`. Their prior values are labeled last seen. Copy clarification uses only the selected paper identifier, relevant notice/row labels and dates, a factual issue and one question. It does not send messages. A different source pair clears previous review and clarification state. Complete revision acceptance is blocked until all relevant records are resolved and suggestions reviewed.

## Reproduce

```sh
pnpm --dir web delta:test
pnpm --dir web delta:build
pnpm --dir web lint
pnpm --dir web exec eslint vite.delta.config.ts vitest.delta.config.ts --max-warnings 0
pnpm --dir web test src/tests/dashboard.test.tsx
pnpm --dir web delta:preview
```

Measured evidence:

- 24 tests across three isolated Exam Delta suites pass, including raw BOM hashing, multiline evidence at physical lines 2–3, invalid date at line 4, byte/row bounds, aliases, stale/reversed patches, duplicates, separate sittings, cancellation, repeat application, a subsequent revision, review isolation, input invalidation, complete-baseline enforcement and clarification privacy.
- The test-only evaluation set matches all 15 independently authored labels: 12 changed sittings, 3 unchanged. The two sittings of E-08 remain distinct. A move with a room change counts once. Evaluation fixtures and expected labels are not imported by the runtime entry.
- Independent fixture arithmetic: Wednesday 6 January 2027; revised exam 10:00–11:00 overlaps section A's lab by 60 minutes; section B's 11:00–12:00 lab only touches the endpoint.
- Real headless Chromium exercised the production build in a fresh anonymous context: sample comparison, review, withheld case without an override, actual clipboard content naming U01 line 4 and U02 line 3, corrected source, cleared prior review, and local BOM/quoted comma/multiline import with original line evidence. Eleven checks passed, with zero page errors and no campus or external requests. Private logs and screenshot remain outside Git.
- Original dashboard regression: 41 tests passed. The original production build and bundle budget check also passed (zero bundle failures). No original Python, authenticated entry, API client, CSP, bundle check or deployment workflow was modified.

This phase does not claim calendar export, personal conflict projections, Python equivalence, issuer authentication, contest eligibility or a completed submission. Phase C adds projections, causal replay, independent engine checks and reviewed calendar export. Before submission the owner must still confirm the original project's actual development start relative to contest kickoff.
