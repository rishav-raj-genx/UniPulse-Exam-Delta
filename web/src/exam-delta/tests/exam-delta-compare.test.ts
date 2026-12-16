import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { compareNotices, acceptRevision, reviewedSnapshot, sittingKey } from '../compare';
import { parseText } from '../csv';
import { samples } from '../samples';
import type { Notice } from '../types';

function replaceRowValue(text: string, field: string, value: string, rowIndex = 1): string {
  const lines = text.trim().split(/\r?\n/), headers = lines[0]?.split(',') ?? [];
  const cells = lines[rowIndex]?.split(',') ?? [];
  cells[headers.indexOf(field)] = value; lines[rowIndex] = cells.join(','); return lines.join('\n');
}
async function single(): Promise<readonly [Notice, Notice]> {
  const base = await parseText(samples.original.split(/\r?\n/).slice(0, 2).join('\n'));
  const patch = await parseText(samples.correction.split(/\r?\n/).slice(0, 2).join('\n'));
  return [base, patch];
}
describe('source-supported revision matching', () => {
  it.each([
    ['valid patch', 'prior_start', '09:00', 'proposed'],
    ['stale prior', 'prior_start', '08:00', 'withheld'],
    ['wrong base', 'base_notice_id', 'UNRELATED', 'withheld'],
    ['reversed revision', 'revision', '1', 'withheld'],
    ['same notice contradiction', 'notice_id', 'U01', 'withheld'],
    ['code correction', 'paper_code', 'DS-CORRECT', 'proposed'],
    ['omitted sitting', 'sitting_id', '', 'proposed'],
    ['invalid interval', 'end', '09:30', 'withheld'],
    ['cancel exact sitting', 'action', 'cancel', 'cancelled'],
  ])('%s', async (_label: string, field: string, value: string, state: string) => {
    const [base, originalPatch] = await single();
    const patch = await parseText(replaceRowValue(originalPatch.text, field, value));
    const digests = [base.digest, patch.digest];
    const before = JSON.stringify([base, patch]);
    expect(compareNotices(base, patch).cases[0]?.state).toBe(state);
    expect(JSON.stringify([base, patch])).toBe(before);
    expect([base.digest, patch.digest]).toEqual(digests);
    expect((await parseText(base.text)).digest).toBe(base.digest);
  });
  it('preserves omitted fields, leaves missing patch rows, and withholds full absences', async () => {
    const base = await parseText(samples.original);
    const patch = await parseText(replaceRowValue(samples.correction.split(/\r?\n/).slice(0, 2).join('\n'), 'room', ''));
    const result = compareNotices(base, patch);
    expect(result.cases[0]?.after?.values.room).toBe('A2');
    expect(result.cases[1]?.state).toBe('unchanged');
    const full = await parseText(replaceRowValue(patch.text, 'mode', 'full'));
    expect(compareNotices(base, full).cases[1]?.state).toBe('withheld');
  });
  it('separates two sittings and refuses an omitted ambiguous sitting', async () => {
    const [base, patch] = await single();
    const line = base.text.split(/\r?\n/)[1] ?? '';
    const two = await parseText(base.text.trim() + '\n' + line.replace('MAIN', 'SECOND'));
    expect(compareNotices(two, patch).cases.map((c) => c.state)).toEqual(['proposed', 'unchanged']);
    const omitted = await parseText(replaceRowValue(patch.text, 'sitting_id', ''));
    expect(compareNotices(two, omitted).cases.filter((c) => c.state === 'withheld')).toHaveLength(1);
  });
  it('coalesces identical duplicates with evidence, holds contradictory duplicates, and preserves unrelated edits', async () => {
    const base = await parseText(samples.original);
    const lines = samples.correction.trim().split(/\r?\n/), first = lines[1] ?? '';
    const identical = await parseText([...lines, first].join('\n'));
    const result = compareNotices(base, identical);
    expect(result.cases[0]?.state).toBe('proposed');
    expect(result.cases[0]?.changes[0]?.evidence).toHaveLength(2);
    const conflicting = await parseText([...lines, first.replace('B3', 'C4')].join('\n'));
    expect(compareNotices(base, conflicting).cases[0]?.state).toBe('withheld');
    expect(result.cases.find((c) => c.after?.values.exam_id === 'EX-399')?.state).toBe('withheld');
  });
  it('reapplies identical revisions without edits and accepts a subsequent explicit base', async () => {
    const [base, patch] = await single();
    const result = compareNotices(base, patch);
    const decisions = { pairKey: result.pairKey, choices: Object.fromEntries(result.cases.map((c) => [c.key, 'accept' as const])) };
    const accepted = acceptRevision(result, decisions);
    expect(compareNotices(accepted, patch).cases.map((c) => c.state)).toEqual(['unchanged']);
    let next = replaceRowValue(patch.text, 'notice_id', 'U03');
    next = replaceRowValue(next, 'base_notice_id', 'U02'); next = replaceRowValue(next, 'revision', '3');
    next = replaceRowValue(next, 'prior_start', '10:00'); next = replaceRowValue(next, 'prior_end', '11:00');
    next = replaceRowValue(next, 'prior_room', 'B3'); next = replaceRowValue(next, 'room', 'C4');
    expect(compareNotices(accepted, await parseText(next)).cases[0]?.changes.map((c) => c.field)).toEqual(['room']);
  });
  it('withholds invalid sources without accepting review overrides', async () => {
    const result = compareNotices(await parseText(samples.original), await parseText(samples.correction));
    const decision = { pairKey: result.pairKey, choices: Object.fromEntries(result.cases.map((c) => [c.key, 'accept' as const])) };
    expect(reviewedSnapshot(result, decision).unresolved).toHaveLength(1);
    expect(() => acceptRevision(result, decision)).toThrow('Resolve');
  });
  it('rejects an unapplied patch as a baseline', async () => {
    const [, patch] = await single();
    const result = compareNotices(patch, patch);
    expect(result.cases.every((c) => c.state === 'withheld')).toBe(true);
  });
  it('matches independently authored 12 changed and 3 unchanged labels', async () => {
    const path = '../examples/exam-delta/evaluation/';
    const base = await parseText(readFileSync(path + 'before.csv', 'utf8'));
    const correction = await parseText(readFileSync(path + 'after.csv', 'utf8'));
    const expected: unknown = JSON.parse(readFileSync(path + 'expected.json', 'utf8'));
    if (!Array.isArray(expected)) throw new Error('Expected evaluation labels');
    const result = compareNotices(base, correction);
    expect(result.cases).toHaveLength(15);
    for (const label of expected as unknown[]) {
      if (typeof label !== 'object' || label === null || !('exam_id' in label) || !('sitting_id' in label) || !('changed' in label)) throw new Error('Invalid evaluation label');
      const item = result.cases.find((c) => (c.after ?? c.before)?.values.exam_id === label.exam_id && (c.after ?? c.before)?.values.sitting_id === label.sitting_id);
      expect(item?.state, JSON.stringify(label)).toBe(label.changed ? (label.exam_id === 'E-04' ? 'cancelled' : 'proposed') : 'unchanged');
    }
    expect(new Set(result.cases.map((c) => sittingKey((c.after ?? c.before)?.values ?? {}))).size).toBe(15);
  });
});
