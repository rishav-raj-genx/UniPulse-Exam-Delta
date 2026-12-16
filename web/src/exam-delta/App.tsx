import type { ReactNode } from 'react';

export function ExamDeltaApp(): ReactNode {
  return (
    <div className="min-h-screen bg-[#f5f4ee] text-[#183b39]">
      <header className="mx-auto flex max-w-5xl items-center justify-between border-b border-[#d6d9ce] px-6 py-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-[13px_13px_13px_2px] bg-[#183b39] text-xl font-bold text-[#f5f4ee]"
          >
            u.
          </span>
          <div>
            <span className="text-lg font-bold tracking-tight">UniPulse Exam Delta</span>
            <span className="ml-3 border-l border-[#b6c2b7] pl-3 text-[10px] font-bold tracking-widest text-[#52655e] uppercase">
              Standalone · Local Only
            </span>
          </div>
        </div>
        <span className="rounded-full border border-[#c9cfc2] bg-[#fffefa] px-3 py-1 text-xs font-medium text-[#52655e]">
          Synthetic teaching example
        </span>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12">
        <section className="rounded-2xl border border-[#d9ded2] bg-[#fffefa] p-8 shadow-sm">
          <p className="text-[11px] font-bold tracking-[1.6px] text-[#78552d] uppercase">
            Deterministic Exam Reconciliation
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#183b39]">
            Compare exam notices without losing proof.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#52655e]">
            Runs entirely in your browser on local CSV files. No campus login, API key, or network
            calls to the campus backend are required.
          </p>
        </section>
      </main>
    </div>
  );
}
