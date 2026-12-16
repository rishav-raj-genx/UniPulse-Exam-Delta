# UniPulse Exam Delta — Provenance & Boundary

## Baseline Source
- **Original Repository:** [rishav-raj-genx/UniPulse](https://github.com/rishav-raj-genx/UniPulse)
- **Reviewed Baseline Commit:** [`d2a40cb012649c47cb01215a88f97a5fa7df54d4`](https://github.com/rishav-raj-genx/UniPulse/tree/d2a40cb012649c47cb01215a88f97a5fa7df54d4)
- **First Visible Commit:** `1bad43ccb3a2a70f9356a454a8e9a7cf6b784a73` (2026-12-05 UTC / 2026-12-06 01:04:57 +0530)
- **Author:** Rishav Raj (`rishavraj.rr1234@gmail.com`), 9 baseline commits (2026-12-06 to 2026-12-10 +0530)

## Runtime vs Reference Boundary
- **Standalone Exam Delta (`web/delta.html`, `web/vite.delta.config.ts`, `web/src/exam-delta/`):** Runs completely offline in memory with `base: './'`, `publicDir: false`, no `AuthProvider`, no `ApiClient`, and no network calls to the campus backend.
- **Original UniPulse Web App (`web/index.html`, `web/vite.config.ts`, `web/src/main.tsx`):** Untouched for authenticated campus sessions, bundle checks (`scripts/check_bundle.mjs`), CSP `_headers`, and deployment workflows.
- **Original Python Engine (`src/unipulse/models.py`, `schedule.py`, `calendar_export.py`):** Preserved untouched; used as a development-only verification reference for supported timed scenarios.

## Old vs New Summary

| Area | Original UniPulse | UniPulse Exam Delta |
|---|---|---|
| Entry & Auth | `web/src/main.tsx` with `AuthProvider` and `VITE_API_BASE_URL` | `web/src/exam-delta/main.tsx` standalone, zero auth/API |
| Schedule & Cohort | `CSE_AIML`, semesters 1–8 | Adds explicit term, paper, sitting, and section scope |
| Notices & Edits | Single-snapshot events and citations | Base + patch/full notice diff, row/column proof, hold contradictions |
| Conflicts | `detect_conflicts` on one snapshot | Before/after projections, new/persistent/changed/resolved, replay undo |
| Calendar Export | `src/unipulse/calendar_export.py` (UID from occurrence ID) | Separate RFC 5545 writer with stable sitting UID and `SEQUENCE` |
