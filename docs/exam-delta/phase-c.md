# Phase C — personal impact and reviewed calendar

C1–C4 completed 16 December 2026, following Phase B commit `b7f249929d4167943f052cd7508050fe0d2a4cf7`.

The standalone comparison now includes a selected sitting and section projection within the loaded dataset, term, branch and semester. Scope filtering happens before interval comparisons. Synthetic labs are read from the downloadable CSV through the same bounded CSV state machine, with row validation. Other datasets explicitly report that no personal lab schedule is loaded; their results cover exams only. No campus requests or credentials are used.

Conflict identities use stable sitting pairs and dated lab instances. Campus timestamps have explicit +05:30 offsets; touching endpoints do not intersect. New, persistent, changed-duration and resolved conflicts are separate. Withheld selected records remain uncertain. The personal projection shows supported proposed changes, honors a skipped suggestion, and the calendar requires review independently.

“Why this clash?” displays original/revised intervals and labs on a shared proportional axis, with exact textual times and overlap minutes. Reverting the complete date/start/end interval preserves room B3. Reverting room preserves time. Replays derive from immutable source data; they never change reviewed rows. A hypothetical view disables calendar download.

The replacement calendar uses dataset/term/exam/sitting UIDs, explicit revision SEQUENCE, UTC timestamps, escaped text, CRLF and UTF-8 safe folding at 75 octets. Original calendar and occurrence contracts are unchanged. Source-pair digests, context and decisions bind approval. Changes invalidate it. Selected unresolved records block the complete export. Explicit cancellations are omitted and named in a downloadable printable change record; an empty active selection has no calendar download. The interface explains manual cancellation reconciliation and recommends a separate test calendar.

## Validation

- `TZ=America/New_York pnpm --dir web delta:test`: 28 distinct tests across seven suites passed, including the prior 24 tests and four new scenario tests.
- `scripts/verify_exam_delta.py` independently constructs original `Event`, `Principal` and `ScheduleWindow` objects and calls `expand_events` / `detect_conflicts`. Six timed input cases match pair keys, UTC start/end, overlap minutes, type and selected section: full overlap, touching endpoint, partial overlap, overnight, midnight and an earlier touching endpoint. No discrepancies. Section filtering is explicit in the oracle. These finite supported scenarios do not establish equivalence of revision matching or every original scheduling feature. CSV line coordinates are not fabricated as PDF pages.
- Section A: one new clash, 60 minutes; section B: zero new clashes. Persistent duration change is not counted as new. Replay checks 60 / 0 / 60 minutes for real / time undo / room undo.
- Independent `icalendar` parsing checks stable UID across time moves, corrected paper code and section selection; revision 1 versus 2; 04:30–05:30 UTC; B3; unchanged sitting preservation; cancellation with another active event; replay idempotence; unresolved blocking; escaped Unicode and folded byte lengths.
- Nine headless Chromium checks on the actual production build in America/New_York passed. The downloaded bytes were independently parsed: one event, B3, 04:30 UTC and sequence 2. No page errors or external requests. Private evidence: `.exam-delta/evidence/phase-c{.ics,.png,-browser.json}`.
- Standalone production build with full TypeScript checks, frontend lint and Python oracle Ruff checks passed. Original Python schedule/calendar regression: 125 passed. Original dashboard regression: 41 passed.

No disposable third-party calendar importer was available or used. Interoperability is established only with the independent `icalendar` parser; no real calendar was touched. Personal lab file import and broader context controls remain experience work, while this phase supplies the complete synthetic judge scenario. Owner confirmation of the original development start remains required before submission.

Calendar format reference: [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545.html).
