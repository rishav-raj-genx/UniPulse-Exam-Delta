import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ExamDeltaApp } from '../App';
import { parseText } from '../csv';
import { compareNotices, reviewedSnapshot, reviewCase } from '../compare';
import { clarificationText } from '../clarification';
import { samples } from '../samples';

describe('review safety and useful clarification', () => {
  it('copies the two relevant source rows, keeps contradictions withheld, and resets reviews for a corrected pair', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<ExamDeltaApp />);
    fireEvent.click(screen.getByRole('button', { name: 'Try these two notices' }));
    const main = await screen.findByRole('article', { name: 'Case EX-301' });
    const bad = screen.getByRole('article', { name: 'Case EX-399' });
    expect(within(bad).getByText('withheld')).toBeInTheDocument();
    expect(within(bad).queryByRole('button', { name: 'Review change' })).not.toBeInTheDocument();
    fireEvent.click(within(main).getByRole('button', { name: 'Review change' }));
    expect(within(main).getByText('reviewed')).toBeInTheDocument();
    fireEvent.click(within(bad).getByRole('button', { name: 'Copy clarification' }));
    await screen.findByText('Clarification copied. Nothing was sent.');
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('U01 lines 4–4 gives 2027-01-08, Friday. U02 lines 3–3 gives 2027-01-08, Monday.'));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Which date and weekday should apply to this sitting?'));
    fireEvent.click(screen.getByRole('button', { name: 'Load corrected source' }));
    await waitFor(() => { expect(within(screen.getByRole('article', { name: 'Case EX-399' })).getByText('unchanged')).toBeInTheDocument(); });
    expect(within(screen.getByRole('article', { name: 'Case EX-301' })).getByText('proposed')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Clarification text' })).not.toBeInTheDocument();
  });
  it('releases only the affected source case, rejects stale approval keys, and lets the student skip a supported change', async () => {
    const base = await parseText(samples.original);
    const first = compareNotices(base, await parseText(samples.correction));
    const second = compareNotices(base, await parseText(samples.corrected));
    const a = first.cases.filter((c) => c.before?.values.exam_id !== 'EX-399');
    const b = second.cases.filter((c) => c.before?.values.exam_id !== 'EX-399');
    expect(a.map((c) => ({ key: c.key, state: c.state, values: c.after?.values, changes: c.changes.map(({ field, previous, proposed }) => ({ field, previous, proposed })) }))).toEqual(b.map((c) => ({ key: c.key, state: c.state, values: c.after?.values, changes: c.changes.map(({ field, previous, proposed }) => ({ field, previous, proposed })) })));
    const choices = Object.fromEntries(first.cases.map((c) => [c.key, 'accept' as const]));
    const old = { pairKey: first.pairKey, choices };
    expect(reviewedSnapshot(first, old).unresolved).toHaveLength(1);
    expect(reviewedSnapshot(second, old).unresolved).toHaveLength(1);
    const moved = first.cases[0];
    if (!moved) throw new Error('Missing moved sitting');
    const skip = { pairKey: first.pairKey, choices: { [moved.key]: 'skip' as const } };
    expect(reviewCase(first, moved, skip).after?.values).toMatchObject({ start: '09:00', room: 'A2' });
  });
  it('invalidates prior comparison when input files change or an incomplete pair is submitted', async () => {
    const { container } = render(<ExamDeltaApp />);
    fireEvent.click(screen.getByRole('button', { name: 'Try these two notices' }));
    await screen.findByRole('article', { name: 'Case EX-301' });
    const input = container.querySelector('input[type=file]');
    if (!input) throw new Error('Missing local file input');
    fireEvent.change(input);
    expect(screen.queryByRole('article', { name: 'Case EX-301' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try these two notices' }));
    await screen.findByRole('article', { name: 'Case EX-301' });
    fireEvent.click(screen.getByRole('button', { name: 'Compare local notices' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Select both CSV notices.');
    expect(screen.queryByRole('article', { name: 'Case EX-301' })).not.toBeInTheDocument();
  });
  it('omits student information, paths, contact text and unrelated papers from clarification', async () => {
    const result = compareNotices(await parseText(samples.original), await parseText(samples.correction));
    const bad = result.cases.find((c) => c.state === 'withheld');
    if (!bad) throw new Error('Expected withheld case');
    const text = clarificationText(bad);
    expect(text).toContain('paper OS399');
    expect(text).not.toMatch(/Data Systems|EX-301|Discrete|@|\.csv|\/Users|student/i);
    expect(text.match(/\?/g)).toHaveLength(1);
  });
});
