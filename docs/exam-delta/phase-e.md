# Phase E — evaluation and recording candidate

E1–E4 completed 16 December 2026 from Phase D `f93fdf8a6b363c02a4831ca048457408453f30ce`.

The [evaluation](evaluation.md) reports sitting-level counts and exclusions rather than a blanket accuracy score. The committed E1 tests add an independently authored overnight correction, field-level expected values, reversed rows, seven unsupported attempts, full-notice omissions, identical accepted reimport and section-specific new/resolved clashes when either the exam or lab moves. Unsupported attempts receive no successful-match credit. Browser lab-revision import remains outside delivered functionality.

The root `./exam-delta.sh` checks Node 24.19.0/pnpm 11.24.0, installs frozen frontend dependencies, builds and prints the standalone loopback URL. An isolated clean source copy ran this entire path; Chromium imported shipped CSVs and downloaded calendars without an API, account, model or outside request. The [README](../../README.md) now leads with exact standalone instructions and limitations, while preserving the original documentation and credit.

A real-app silent rehearsal runs for 140.000 seconds, verified by ffprobe. Eight raw captures and a small selected gallery are private. The direct 1440×960 cover is 3:2; the computed A clash is visible in the first ten seconds with no audio. The selected images include the B control, exact old/revised source rows and time-only replay. A spoken action-linked draft is separate; no final narrated F2 recording or submission is claimed. Browser-only capture excludes desktop/account UI and private paths.

## Focused release checks

- 32 Exam Delta tests in nine suites, including E1 evaluation, six supported independent Python-engine parity cases and calendar round trips.
- 125 original schedule/calendar Python regressions and 41 dashboard regressions.
- `uv run --no-sync mypy --strict src scripts`: all 36 source files pass. Ruff check/format pass for the changed verification script; frontend lint and TypeScript checks pass.
- Standalone build passes. Original build passes with the current CI command `VITE_API_BASE_URL=https://127.0.0.1:4173 pnpm --dir web build`; unchanged `node scripts/check_bundle.mjs` reports no budget failures.
- Two production browser journeys at 390 and 1366 px on the frozen static directory, served by a dependency-free Node loopback server: sample, section switch, exact-source dialog/focus restoration, replay, reset, review, actual download, invalid input isolation, reset files and reordered source lines. Zero page errors, outside requests or axe violations in workspace/source views. Actual downloads independently parse with `icalendar`.
- The clean-copy setup, full frozen directory, static archive/checksum, browser harness, recordings and release manifest remain under ignored `.exam-delta/`. This is a local build package, not a deployment; `file://` support is not claimed.

The previous remote CI run failed at strict typing in Exam Delta's test-only calendar verifier: `int(e["SEQUENCE"])` received a broad `icalendar` property union. Its failure log was preserved privately. The one-line fix converts the serialized sequence to string before integer parsing, preserving output while satisfying strict typing. All calendar/parity tests were rerun. No original engine behavior, thresholds, CSP, authentication, deployment workflows or lockfiles changed. Remote CI status for the final release is recorded live in the private release manifest, separately from these local results.

The baseline diff was reviewed by changed path and relevant contracts. Protected original backend/tests, auth/API entry, CSP, deployment workflows and bundle checker remain unchanged. Historical prompts match the reviewed source byte-for-byte; the controlling parent prompts and private artifacts remain outside Git. No real student input, credentials, model weights or generated build files were added to the release commit.

Remaining limitations: synthetic coverage only; CSV only; no private campus lab projection or arbitrary lab-revision import; issuer authenticity is not verified; third-party calendar importer behavior is untested. Owner confirmation of original development start is still required before F3. Next command: **Run F1 from prompts.md**.
