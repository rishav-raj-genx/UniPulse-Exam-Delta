import { sittingKey } from './compare';
import type { Comparison, NoticeRow, Values } from './types';
export interface StudentContext { readonly dataset: string; readonly term: string; readonly branch: string; readonly semester: string; readonly section: string; readonly sittings: readonly string[] }
export interface TimedItem { readonly key: string; readonly kind: 'exam' | 'lab'; readonly values: Values }
export interface Clash { readonly key: string; readonly left: TimedItem; readonly right: TimedItem; readonly start: number; readonly end: number; readonly minutes: number; readonly type: string }
export interface ClashDelta { readonly key: string; readonly state: 'new' | 'persistent' | 'changed-duration' | 'resolved'; readonly before: Clash | undefined; readonly after: Clash | undefined }
export function applies(v: Values, c: StudentContext): boolean {
  return v.dataset === c.dataset && v.term === c.term && v.branch === c.branch && v.semester === c.semester && (v.sections === '*' || (v.sections ?? '').split('|').includes(c.section));
}
export function instant(date: string, time: string): number {
  const result = Date.parse(`${date}T${time}:00+05:30`);
  if (!Number.isFinite(result)) throw new Error('A valid campus date and time are required.');
  return result;
}
export function interval(v: Values): readonly [number, number] {
  const start = instant(v.date ?? '', v.start ?? ''), end = instant(v.end_date || v.date || '', v.end ?? '');
  if (end <= start) throw new Error('End must follow start; overnight events require an explicit end date.');
  return [start, end];
}
export function project(rows: readonly NoticeRow[], labs: readonly Values[], c: StudentContext): readonly TimedItem[] {
  return [...rows.filter((r) => !r.errors.length && applies(r.values, c) && c.sittings.includes(sittingKey(r.values))).map((r): TimedItem => ({ key: sittingKey(r.values), kind: 'exam', values: r.values })), ...labs.filter((v) => applies(v, c)).map((v): TimedItem => ({ key: JSON.stringify([v.dataset, v.lab_id, v.date]), kind: 'lab', values: v }))];
}
export function conflicts(items: readonly TimedItem[]): readonly Clash[] {
  const found: Clash[] = [];
  items.forEach((left, i) => { items.slice(i + 1).forEach((right) => {
    const a = interval(left.values), b = interval(right.values), start = Math.max(a[0], b[0]), end = Math.min(a[1], b[1]);
    if (start < end) found.push({ key: JSON.stringify([left.key, right.key].sort()), left, right, start, end, minutes: (end - start) / 60000, type: left.kind === right.kind ? `${left.kind}_${right.kind}` : 'exam_lab' });
  }); });
  return found;
}
export function conflictDelta(before: readonly Clash[], after: readonly Clash[]): readonly ClashDelta[] {
  const a = new Map(before.map((c) => [c.key, c])), b = new Map(after.map((c) => [c.key, c]));
  return [...new Set([...a.keys(), ...b.keys()])].map((key) => ({ key, before: a.get(key), after: b.get(key), state: !a.has(key) ? 'new' : !b.has(key) ? 'resolved' : a.get(key)?.minutes === b.get(key)?.minutes ? 'persistent' : 'changed-duration' }));
}
export function replay(result: Comparison, rows: readonly NoticeRow[], key: string, mode: 'time' | 'room' | 'real'): readonly NoticeRow[] {
  const item = result.cases.find((c) => c.key === key);
  if (mode === 'real' || !item?.before) return rows;
  const prior = item.before.values;
  return rows.map((r) => sittingKey(r.values) !== key ? r : { ...r, values: { ...r.values, ...Object.fromEntries((mode === 'room' ? ['room'] : ['date', 'start', 'end', 'end_date', 'weekday']).map((f) => [f, prior[f] ?? ''])) } });
}
