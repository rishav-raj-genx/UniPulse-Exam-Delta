import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { acceptRevision, compareNotices, sittingKey } from '../compare';
import { parseText, parseLabs } from '../csv';
import { conflictDelta, conflicts, project } from '../impact';
import { samples } from '../samples';
import type { ComparisonCase, Notice } from '../types';

interface Label { readonly exam_id: string; readonly sitting_id: string; readonly changed: boolean }
function labels(value: unknown): readonly Label[] {
  if (!Array.isArray(value)) throw new Error('Expected labels');
  return value.map((item: unknown) => {
    if (typeof item !== 'object' || item === null || !('exam_id' in item) || typeof item.exam_id !== 'string' || !('sitting_id' in item) || typeof item.sitting_id !== 'string' || !('changed' in item) || typeof item.changed !== 'boolean') throw new Error('Invalid label');
    return { exam_id: item.exam_id, sitting_id: item.sitting_id, changed: item.changed };
  });
}
function edit(text: string, field: string, value: string): string {
  const lines = text.trim().split('\n'), header = lines[0]?.split(',') ?? [], row = lines[1]?.split(',') ?? [];
  row[header.indexOf(field)] = value;
  return [lines[0], row.join(','), ...lines.slice(2)].join('\n');
}
function single(text: string): string { return text.trim().split('\n').slice(0, 2).join('\n'); }
function reversed(text: string): string { const [head, ...rows] = text.trim().split('\n'); return [head, ...rows.reverse()].join('\n'); }
function automated(item: ComparisonCase): boolean { return item.state === 'proposed' || item.state === 'cancelled'; }
function score(base: Notice, patch: Notice, expected: readonly Label[]): void {
  const cases = compareNotices(base, patch).cases;
  expect(cases).toHaveLength(expected.length);
  const actual = expected.map((label) => {
    const item = cases.find((c) => (c.after ?? c.before)?.values.exam_id === label.exam_id && (c.after ?? c.before)?.values.sitting_id === label.sitting_id);
    if (!item) throw new Error(`Missed sitting ${label.exam_id}/${label.sitting_id}`);
    return { changed: label.changed, matched: automated(item), held: item.state === 'withheld' };
  });
  expect(actual.filter((r) => r.changed && r.matched)).toHaveLength(expected.filter((r) => r.changed).length);
  expect(actual.filter((r) => !r.changed && r.matched)).toHaveLength(0);
  expect(actual.filter((r) => r.changed && !r.matched)).toHaveLength(0);
  expect(actual.filter((r) => r.held)).toHaveLength(0);
}
test('E1 independently labeled supported sittings: 13/13 changes, 0/4 false flags, order invariant', async () => {
  const folder = '../examples/exam-delta/evaluation/';
  const before = readFileSync(folder + 'before.csv', 'utf8'), after = readFileSync(folder + 'after.csv', 'utf8');
  const expected = labels(JSON.parse(readFileSync(folder + 'expected.json', 'utf8')) as unknown);
  score(await parseText(reversed(before)), await parseText(reversed(after)), expected);
  const measured = compareNotices(await parseText(before), await parseText(after));
  const fieldLabels: Readonly<Record<string, Readonly<Record<string, string>>>> = {
    'E-01/MAIN': { start: '10:00', end: '11:00', room: 'B3' },
    'E-02/MAIN': { room: 'C4' }, 'E-03/MAIN': { date: '2027-01-13' },
    'E-04/MAIN': {},
    'E-05/MAIN': { paper_code: 'P05', title: 'Evaluation paper 5', date: '2027-01-06', weekday: 'Wednesday', start: '09:00', end: '10:00', room: 'A2' },
    'E-06/MAIN': { paper_code: 'P06-CORRECT' }, 'E-07/MAIN': { start: '12:00', end: '13:00' },
    'E-08/MAIN': { room: 'D1' }, 'E-08/SECOND': { room: 'D2' }, 'E-10/MAIN': { room: 'D3' },
    'E-11/MAIN': { title: 'Corrected evaluation title' }, 'E-12/MAIN': { end: '10:30' },
    'E-13/MAIN': {}, 'E-14/MAIN': {}, 'E-15/MAIN': {},
  };
  for (const item of measured.cases) {
    const v = (item.after ?? item.before)?.values;
    expect(Object.fromEntries(item.changes.map((c) => [c.field, c.proposed]))).toEqual(fieldLabels[`${v?.exam_id ?? ''}/${v?.sitting_id ?? ''}`]);
    if (v?.exam_id === 'E-04') expect(item.state).toBe('cancelled');
  }

  const unseenBefore = readFileSync(folder + 'unseen-before.csv', 'utf8'), unseenAfter = readFileSync(folder + 'unseen-after.csv', 'utf8');
  score(await parseText(unseenBefore), await parseText(unseenAfter), [{ exam_id: 'Q-21', sitting_id: 'EVENING', changed: true }, { exam_id: 'Q-22', sitting_id: 'MAIN', changed: false }]);
  const unseen = compareNotices(await parseText(unseenBefore), await parseText(unseenAfter));
  expect(unseen.cases[0]?.changes.map((c) => c.field)).toEqual(['start', 'end', 'room']);
  expect(unseen.cases[0]?.after?.values.end_date).toBe('2027-02-02');
});
test('E1 seven unsupported correction attempts withheld; missing full row never cancels', async () => {
  const before = single(samples.original), patch = single(samples.correction);
  const variants = [
    edit(patch, 'weekday', 'Monday'), edit(patch, 'prior_start', '08:00'),
    edit(patch, 'base_notice_id', 'WRONG'), edit(patch, 'revision', '1'),
    edit(patch, 'sections', ''),
    patch + '\n' + (patch.split('\n')[1] ?? '').replace('B3', 'C9'),
  ];
  for (const input of variants) {
    const result = compareNotices(await parseText(before), await parseText(input));
    expect(result.cases.some((c) => c.state === 'withheld')).toBe(true);
    expect(result.cases.filter(automated)).toHaveLength(0);
  }
  const two = before + '\n' + (before.split('\n')[1] ?? '').replace('MAIN', 'SECOND');
  const ambiguous = compareNotices(await parseText(two), await parseText(edit(patch, 'sitting_id', '')));
  expect(ambiguous.cases.filter((c) => c.state === 'withheld')).toHaveLength(1);
  expect(ambiguous.cases.filter(automated)).toHaveLength(0);
  const missing = compareNotices(await parseText(samples.original), await parseText(edit(patch, 'mode', 'full')));
  expect(missing.cases.filter((c) => c.state === 'cancelled')).toHaveLength(0);
  expect(missing.cases.filter((c) => c.state === 'withheld')).toHaveLength(2);
  const base = await parseText(before), correction = await parseText(patch), result = compareNotices(base, correction);
  const accepted = acceptRevision(result, { pairKey: result.pairKey, choices: Object.fromEntries(result.cases.map((c) => [c.key, 'accept' as const])) });
  expect(compareNotices(accepted, correction).cases.every((c) => c.state === 'unchanged')).toBe(true);
});
test('E1 per-section clashes including moving the lab instead of the exam', async () => {
  const base = await parseText(single(samples.original)), corrected = await parseText(single(samples.correction));
  const result = compareNotices(base, corrected), rows = result.cases.flatMap((c) => c.after ? [c.after] : []);
  for (const section of ['A', 'B']) {
    const context = { dataset: 'SYNTHETIC-CAMPUS', term: '2026-27-T3', branch: 'CSE_AIML', semester: '3', section, sittings: base.rows.map((r) => sittingKey(r.values)) };
    const labs = parseLabs(samples.labs);
    const before = conflicts(project(base.rows, labs, context)), after = conflicts(project(rows, labs, context));
    expect(conflictDelta(before, after).filter((c) => c.state === 'new')).toHaveLength(section === 'A' ? 1 : 0);
    expect(conflictDelta(after, before).filter((c) => c.state === 'resolved')).toHaveLength(section === 'A' ? 1 : 0);
    const movedLabs = labs.map((lab) => lab.sections === 'A' ? { ...lab, start: '09:00', end: '10:00' } : lab);
    const moved = conflicts(project(base.rows, movedLabs, context));
    expect(conflictDelta(before, moved).filter((c) => c.state === 'new')).toHaveLength(section === 'A' ? 1 : 0);
    expect(conflictDelta(moved, before).filter((c) => c.state === 'resolved')).toHaveLength(section === 'A' ? 1 : 0);
  }
});
