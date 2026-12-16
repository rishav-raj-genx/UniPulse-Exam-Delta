import { lazy, Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
const LocalComparison = lazy(async () => { const module = await import('../exam-delta/App'); return { default: module.ExamDeltaApp }; });
interface Props { readonly signal: AbortSignal }
export function ExamDeltaEntry({ signal }: Props): ReactNode {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const clear = (): void => { setOpen(false); };
    signal.addEventListener('abort', clear, { once: true });
    return () => { signal.removeEventListener('abort', clear); };
  }, [signal]);
  if (signal.aborted) return null;
  return <aside aria-label="Separate local comparison"><p>Exam Delta uses explicit local files. Your authorized schedule is not copied: campus occurrences lack section metadata needed for a safe projection. Synthetic labs are labeled examples.</p>
    <button type="button" onClick={() => { setOpen(!open); }}>{open ? 'Close local comparison' : 'Open local exam comparison'}</button>
    {open && <Suspense fallback={<p role="status">Loading local comparison…</p>}><LocalComparison /></Suspense>}
  </aside>;
}
