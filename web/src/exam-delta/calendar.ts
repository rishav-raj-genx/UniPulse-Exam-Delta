import { reviewedSnapshot, sittingKey } from './compare';
import { applies, interval } from './impact';
import type { StudentContext } from './impact';
import type { Comparison, ReviewDecisions, Values } from './types';
export interface CalendarResult { readonly ics: string | null; readonly summary: string }
function identity(v: Values): string { return JSON.stringify([v.dataset, v.term, v.exam_id, v.sitting_id]); }
function text(value: string): string {
  if (Array.from(value).some((c) => { const n = c.charCodeAt(0); return (n < 32 && ![9, 10, 13].includes(n)) || n === 127; })) throw new Error('Unsupported calendar control character.');
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}
function stamp(value: number): string { return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'); }
function fold(line: string): string {
  const lines: string[] = []; let current = '';
  for (const char of line) { if (new TextEncoder().encode(current + char).length > 75) { lines.push(current); current = ' '; } current += char; }
  return [...lines, current].join('\r\n');
}
function buildCalendarSnapshot(result: Comparison, decisions: ReviewDecisions, context: StudentContext, generated: Date): CalendarResult {
  const snapshot = reviewedSnapshot(result, decisions);
  const relevant = result.cases.filter((c) => [c.before, c.after].some((r) => r && applies(r.values, context) && context.sittings.includes(sittingKey(r.values))));
  const unresolved = relevant.filter((c) => snapshot.unresolved.includes(c.key));
  const rows = snapshot.rows.filter((r) => applies(r.values, context) && context.sittings.includes(sittingKey(r.values)));
  const summary = ['Unofficial Exam Delta replacement snapshot', `Section ${context.section} · ${context.term}`, ...relevant.map((c) => `${(c.before ?? c.after)?.values.paper_code ?? ''} / ${(c.before ?? c.after)?.values.sitting_id ?? ''}: ${snapshot.unresolved.includes(c.key) ? 'UNRESOLVED — omitted; complete export blocked' : snapshot.cancellations.includes(c.key) ? 'CANCELLED — manually remove old calendar entry' : c.state === 'unchanged' ? 'unchanged' : decisions.choices[c.key] === 'skip' ? 'skipped — prior retained' : 'reviewed replacement'}`), `Active sittings: ${String(rows.length)}. Unresolved: ${String(unresolved.length)}.`, 'Import does not guarantee updates or removal. Test in a separate calendar.'].join('\n');
  if (unresolved.length || !rows.length) return { ics: null, summary };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//UniPulse Exam Delta//Replacement 1//EN', 'CALSCALE:GREGORIAN'];
  const unique = new Set<string>();
  for (const row of rows) {
    const id = identity(row.values);
    if (unique.has(id)) throw new Error('Multiple active records share a calendar identity. Clarify scope.');
    unique.add(id);
    const item = relevant.find((c) => c.key === sittingKey(row.values));
    const changed = item && item.state !== 'unchanged' && decisions.pairKey === result.pairKey && decisions.choices[item.key] === 'accept';
    const revision = changed ? result.correction.revision : Number(row.values.revision || result.base.revision);
    if (!Number.isSafeInteger(revision) || revision < 0) throw new Error('Calendar revision must be an explicit nonnegative integer.');
    const [start, end] = interval(row.values);
    lines.push('BEGIN:VEVENT', `UID:${encodeURIComponent(id)}@exam-delta.invalid`, `SEQUENCE:${String(revision)}`, `DTSTAMP:${stamp(generated.getTime())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${text(`${row.values.paper_code ?? ''} ${row.values.title ?? ''}`)}`, `LOCATION:${text(row.values.room ?? '')}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return { ics: lines.map(fold).join('\r\n') + '\r\n', summary };
}

export function calendarSnapshot(result: Comparison, decisions: ReviewDecisions, context: StudentContext, generated: Date): CalendarResult {
  try { return buildCalendarSnapshot(result, decisions, context, generated); }
  catch (cause: unknown) { return { ics: null, summary: `Calendar withheld: ${cause instanceof Error ? cause.message : 'Unable to validate calendar. Supply corrected source data.'}` }; }
}
