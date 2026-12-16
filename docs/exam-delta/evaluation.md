# Synthetic evaluation — 16 December 2026

Reproduce from the repository root after the frontend quick start: `uv sync --frozen --group dev`, then `pnpm --dir web delta:test`. The full test suite uses the pinned Python/uv development environment for independent engine/calendar checks; the standalone application does not. The three E1 tests are in `web/src/exam-delta/tests/evaluation.test.ts`; prior parser, matching, replay, parity and calendar tests run alongside them. Expected labels were written independently of engine outputs. These small synthetic cases cannot establish accuracy on real university notices, time saved or student adoption.

| Sitting-level measure | Actual / denominator | Meaning |
|---|---:|---|
| Correctly matched supported changed sittings | 13 / 13 | Original B1 set: 12; new overnight correction: 1 |
| Wrong automated changes | 0 / 13 proposed or cancelled sittings | Matched identity and expected change state |
| Missed supported changes | 0 / 13 labeled changes | Withheld attempts are reported separately below |
| Unchanged sittings incorrectly flagged | 0 / 4 unchanged sittings | Original set: 3; new unseen set: 1 |
| Unsupported attempted edits correctly withheld | 7 / 7 attempted edits | Invalid weekday, stale prior value, wrong base, reversed revision, missing section, contradictory duplicates, ambiguous sitting |
| Absent full-notice records withheld | 2 / 2 omitted sittings | Neither becomes a cancellation |
| Identical accepted reimport | 1 / 1 sitting unchanged | No second automated edit |

Withheld cases receive **no successful-match credit**. Their intended changes are not independently verifiable from the supplied source pair, so they are outside the 13 supported-change denominator. The seven unsupported attempts remain seven unresolved attempts, not seven correct reconciliations. Ambiguous sitting testing uses two baseline sessions but one ambiguous incoming edit; untouched baseline sittings are not counted as additional ambiguity successes. Duplicate evidence rows are counted once per logical sitting.

The B1 fixtures and labels live in `examples/exam-delta/evaluation/{before.csv,after.csv,expected.json}`. The E1 test reverses both input row orders before comparing. E-08 MAIN and SECOND count as separate sittings. Missing patch rows remain unchanged; explicit E-04 cancellation counts as one changed sitting. The additional `unseen-before.csv` / `unseen-after.csv` describe a different synthetic dataset/term and a 23:00–01:00 sitting moved to 23:30–01:30 with explicit next-day end date, room N1 → N7, and an untouched Logic sitting. This fixture was authored for E1 rather than obtained from the original demo. It is still an implementer-authored synthetic test, not an external blind benchmark.

Field-level details are separate from sitting counts: E-01 changes start/end/room once; E-02 room; E-03 date; E-04 cancellation; E-05 new sitting; E-06 paper code; E-07 start/end; E-08 MAIN and SECOND each room; E-10 section-B room; E-11 title; E-12 end. Unseen Q-21 changes start/end/room while retaining its explicit end date. A multi-field edit never inflates the sitting-level numerator. The unseen field set and inherited end date are asserted directly; the full matching suite also checks individual field inheritance, source coordinates and prior-value guards.

| Independent projection scenario | Section A new / resolved | Section B new / resolved |
|---|---:|---:|
| Exam moves 09:00–10:00 → 10:00–11:00 | 1 / 0 | 0 / 0 |
| Restore exam's original interval | 0 / 1 | 0 / 0 |
| Original exam unchanged; A lab moves 10:00–11:00 → 09:00–10:00 | 1 / 0 | 0 / 0 |
| Restore the lab interval | 0 / 1 | 0 / 0 |

These lab-movement checks exercise the same pure projection/conflict implementation used by the app with distinct before/after lab inputs. The current UI provides a synthetic/no-labs selector, not arbitrary lab-revision reconciliation. No claim is made that the browser imports two lab revisions. Supported engine parity remains six explicit cases, including midnight and touching endpoints; it does not validate notice identity matching.

**Failure mode / limitation:** an incoming edit without a sitting ID cannot choose between two sessions of the same paper. The tool withholds that edit and requests clarification; it cannot automatically finish a replacement calendar for that unresolved sitting. Invalid weekday and stale prior-value fixtures are similarly held. No unsafe silent update was observed in these tests. This result covers these fixtures only. All adversarial inputs are constructed deterministically in the committed test before comparison, so any failure retains its exact reproduction; no failing production input was discarded or repaired in this phase.
