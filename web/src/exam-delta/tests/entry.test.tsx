import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { ExamDeltaEntry } from '../../components/ExamDeltaEntry';
test('local comparison unmounts on authorization loss without campus data', async () => {
  const controller = new AbortController();
  render(<ExamDeltaEntry signal={controller.signal} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open local exam comparison' }));
  await screen.findByRole('button', { name: 'Compare sample notices' });
  fireEvent.click(screen.getByRole('button', { name: 'Compare sample notices' }));
  await screen.findByRole('article', { name: 'Case EX-301' });
  fireEvent.click(screen.getByRole('button', { name: 'Close local comparison' }));
  expect(screen.queryByRole('article', { name: 'Case EX-301' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open local exam comparison' }));
  await screen.findByRole('button', { name: 'Compare sample notices' });
  expect(screen.queryByRole('article', { name: 'Case EX-301' })).not.toBeInTheDocument();
  act(() => { controller.abort(); });
  expect(screen.queryByRole('button', { name: 'Compare sample notices' })).not.toBeInTheDocument();
});
