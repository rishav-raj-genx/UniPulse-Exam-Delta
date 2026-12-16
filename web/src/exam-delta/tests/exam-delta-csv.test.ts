import { describe, expect, it } from 'vitest';
import { parseNotice, parseText, MAX_BYTES } from '../csv';
import { samples } from '../samples';

describe('Exam Delta CSV evidence', () => {
  it('retains BOM bytes in digest, quoted commas, escaped quotes and multiline physical lines', async () => {
    const input = '\uFEFF' + samples.original.replace(/\r?\n/g, '\r\n').replace('Data Systems', '"Data, ""Systems""\r\nExam"').replace('2027-01-07', '2027-02-30');
    const notice = await parseText(input);
    const first = notice.rows[0];
    expect(first?.sources[0]).toMatchObject({ lineStart: 2, lineEnd: 3 });
    expect(first?.sources[0]?.cells.title?.raw).toBe('Data, "Systems"\r\nExam');
    expect(first?.sources[0]?.original).toContain('"Data, ""Systems""');
    expect(notice.rows[1]?.sources[0]).toMatchObject({ lineStart: 4, lineEnd: 4 });
    expect(notice.rows[1]?.errors).toContain('date: invalid ISO date.');
    expect(notice.digest).not.toBe((await parseText(input.slice(1))).digest);
    expect(Object.isFrozen(first?.values)).toBe(true);
  });
  it('keeps expected and proposed values distinct and flags contradictory weekdays', async () => {
    const n = await parseText(samples.correction);
    expect(n.rows[0]?.values).toMatchObject({ prior_start: '09:00', start: '10:00' });
    expect(n.rows[1]?.errors).toContain('weekday: disagrees with date; clarify the source.');
  });
  it('requires explicit alias mapping and rejects duplicates', async () => {
    const alias = samples.original.replace('paper_code', 'exam code');
    await expect(parseText(alias)).rejects.toThrow('Missing column');
    expect((await parseText(alias, { 'exam code': 'paper_code' })).rows).toHaveLength(3);
    await expect(parseText(samples.original.replace('title', 'room'))).rejects.toThrow('Duplicate');
  });
  it('rejects bounds, invalid UTF-8, malformed quoting, metadata and missing headers', async () => {
    await expect(parseNotice(new Uint8Array(MAX_BYTES + 1))).rejects.toThrow('1 MiB');
    await expect(parseNotice(new Uint8Array([0xc3, 0x28]))).rejects.toThrow('UTF-8');
    await expect(parseText(samples.original.replace('Data Systems', '"unclosed'))).rejects.toThrow('Unclosed');
    await expect(parseText(samples.original.replace('Asia/Kolkata', 'UTC'))).rejects.toThrow('inconsistent');
    await expect(parseText('title\nexam')).rejects.toThrow('Missing column');
    const [header, row] = samples.original.trim().split(/\r?\n/);
    await expect(parseText([header, ...Array<string>(501).fill(row ?? '')].join('\n'))).rejects.toThrow('500');
  });
});
