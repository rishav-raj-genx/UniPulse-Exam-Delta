import type { ComparisonCase, SourceRow } from './types';
function safeLabel(value: string | undefined): string { return value && /^[A-Za-z0-9_-]{1,40}$/.test(value) ? value : '(source label)'; }
function rowLabel(row: SourceRow): string { return `${safeLabel(row.noticeId)} lines ${String(row.lineStart)}–${String(row.lineEnd)}`; }
function dateStatement(row: SourceRow): string {
  const date = row.cells.date?.normalized, day = row.cells.weekday?.normalized;
  const safeDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '(date omitted)';
  const safeDay = day && /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/.test(day) ? day : '(weekday omitted)';
  return `${safeDate}, ${safeDay}`;
}
export function clarificationText(item: ComparisonCase): string {
  if (item.state !== 'withheld') throw new Error('Clarification is only available for a withheld case.');
  const before = item.before?.sources[0];
  const after = item.after?.sources.at(-1);
  const labels = [...new Set([before, after].filter((row): row is SourceRow => row !== undefined))];
  const paper = safeLabel((item.after ?? item.before)?.values.paper_code);
  const issue = item.reason.includes('weekday') ? 'The supplied weekday disagrees with its date.' : 'The comparison cannot safely apply the supplied revision.';
  const question = item.reason.includes('weekday') ? 'Which date and weekday should apply to this sitting?' : 'Which notice and sitting values should replace the selected baseline?';
  return `Please clarify paper ${paper}. ${labels.map((row) => `${rowLabel(row)} gives ${dateStatement(row)}.`).join(' ')} ${issue} ${question}`;
}
