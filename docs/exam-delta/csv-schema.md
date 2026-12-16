# Notice CSV schema 1

UTF-8 CSV, at most 1 MiB and 500 data records. Headers are case insensitive. Blank physical lines are ignored, quoted multiline fields retain their physical line range. Downloads include a blank template and synthetic examples. Files stay in browser memory; there are no uploads or persistent student records.

Required columns (blank values are allowed only as described below):

`schema_version,dataset,notice_id,mode,base_notice_id,revision,timezone,term,branch,semester,sections,exam_id,sitting_id,paper_code,title,date,start,end,room,action`

Optional columns: `weekday,end_date` and `prior_` followed by any of `paper_code,title,date,weekday,start,end,end_date,room`.

Use schema_version `1`, timezone `Asia/Kolkata`, explicit stable dataset, term, exam_id and sitting_id. The demo supports branch `CSE_AIML`, semester 1–8; sections use `A|B` or explicit `*` (all). Sections are separate from branch. Use ISO dates and 24-hour HH:MM. Overnight sittings require end_date. Weekday, if supplied, must match the date. Title is bounded to 240 characters, other fields to 100.

`mode=full` describes a complete snapshot: upsert rows require all sitting fields; absences require review and do not mean cancellation. `mode=patch` requires the exact base_notice_id. Blank mutable fields inherit, including sitting_id only if the exam has one unambiguous sitting in that cohort. To clear a field use a full replacement; blanks in patches never clear values. Use an explicit greater revision integer, up to 999999. Neither file order nor filename is precedence. A subsequent correction must refer to the accepted prior notice's ID and revision. Supply prior_* values to check the intended prior state, not to store replacements. `action=cancel` is effective only against an exact existing sitting.

The import control can explicitly map five aliases: `exam code → paper_code`, `exam date → date`, `start time → start`, `end time → end`, `venue → room`. No guessing or positional column mapping. Duplicate headers after mapping are rejected.

Each field retains decoded original text, normalized text, column name, notice ID, physical line range and SHA-256 of original bytes. The full original CSV row syntax is also retained. A digest identifies bytes; it does not verify who issued them. Browser output is an unofficial comparison.
