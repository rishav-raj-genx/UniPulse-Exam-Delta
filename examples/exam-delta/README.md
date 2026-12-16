# Synthetic teaching example

All names, identities, rooms and schedules here are fictional. Campus time is Asia/Kolkata. These CSV files are local inputs, not official university notices. No PDF scanning is involved.

- `original.csv` (U01) and `correction.csv` (U02) move Data Systems on Wednesday 6 January 2027 from 09:00–10:00 A2 to 10:00–11:00 B3.
- `labs.csv`: section A 10:00–11:00 L1; section B 11:00–12:00 L2. The revised exam intersects A for 60 minutes; B touches its endpoint with zero overlap.
- `correction.csv` deliberately gives EX-399 Monday on Friday 8 January. Keep that record pending. `corrected.csv` fixes it; `stale.csv` deliberately quotes the wrong prior start.
- `template.csv` is a blank notice template. Schema: [CSV v1](../../docs/exam-delta/csv-schema.md).
- `evaluation/` is test-only: independently labeled 12 changed logical sittings and 3 unchanged; a time plus room move counts once. E-08 has MAIN and SECOND sittings. E-10 belongs only to B. Expected labels were authored separately from the comparison algorithm. Negative cases belong in separate tests. These files must never be imported into the runtime bundle.
