import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { headerAliases, MAX_BYTES, parseNotice } from './csv';
import { samples } from './samples';
import { ComparisonView } from './ComparisonView';
import type { Notice } from './types';

type Pair = readonly [Notice, Notice];
function downloadCsv(text: string): string { return `data:text/csv;charset=utf-8,${encodeURIComponent(text)}`; }
export function ExamDeltaApp(): ReactNode {
  const [pair, setPair] = useState<Pair | null>(null);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aliases, setAliases] = useState(false);
  const resultPanel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (pair) resultPanel.current?.focus(); }, [pair]);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  const originalFile = useRef<HTMLInputElement>(null);
  const correctionFile = useRef<HTMLInputElement>(null);
  async function load(original: Uint8Array, correction: Uint8Array): Promise<void> {
    const token = ++generation.current;
    setStale(true); setBusy(true); setError('');
    try {
      const parsed = await Promise.all([parseNotice(original, aliases ? headerAliases : {}), parseNotice(correction, aliases ? headerAliases : {})]);
      if (generation.current === token) { setPair([parsed[0], parsed[1]]); setStale(false); }
    } catch (cause: unknown) {
      if (generation.current === token) setError(cause instanceof Error ? cause.message : 'Could not read the CSV notices.');
    } finally { if (generation.current === token) setBusy(false); }
  }
  function loadSample(corrected = false): void {
    void load(new TextEncoder().encode(samples.original), new TextEncoder().encode(corrected ? samples.corrected : samples.correction));
  }
  function invalidate(): void {
    generation.current++; setStale(true); setError(''); setBusy(false);
  }
  async function loadFiles(): Promise<void> {
    const token = ++generation.current;
    setStale(true); setBusy(false); setError('');
    const first = originalFile.current?.files?.[0], second = correctionFile.current?.files?.[0];
    if (!first || !second) { setError('Select both CSV notices.'); return; }
    if (first.size > MAX_BYTES || second.size > MAX_BYTES) { setError('CSV exceeds 1 MiB. Split the notice.'); return; }
    setBusy(true);
    try {
      const bytes = await Promise.all([first.arrayBuffer(), second.arrayBuffer()]);
      if (token === generation.current) await load(new Uint8Array(bytes[0]), new Uint8Array(bytes[1]));
    } catch {
      if (token === generation.current) { setError('Could not read the selected files. Select both files again.'); setBusy(false); }
    }
  }
  return (
    <div className="delta-workspace">
      <header><strong>UniPulse Exam Delta</strong><span>Local only · Unofficial comparison</span></header>
      <main>
        <h1>Compare exam notices without losing proof.</h1>
        <p>Read two local CSV notices. Files stay in memory. No login or uploads.</p>
        <section aria-label="Synthetic teaching example">
          <h2>Synthetic example</h2><div className="source-previews"><pre>Original · Data Systems · 09:00–10:00 · A2</pre><pre>Correction · Data Systems · 10:00–11:00 · B3</pre></div>
          <p>Fictional third-semester CSE_AIML notices · Asia/Kolkata</p>
          <button disabled={busy} onClick={() => { loadSample(); }}>Compare sample notices</button>
          <button disabled={busy} onClick={() => { loadSample(true); }}>Load corrected source</button>
          <p>{(['original', 'correction', 'labs', 'template'] as const).map((key) => <a key={key} href={downloadCsv(samples[key])} download={`${key}.csv`}>Download {key} CSV </a>)}</p>
        </section>
        <section aria-label="Local CSV import">
          <h2>Use my two CSV files</h2>
          <label>Original CSV <input ref={originalFile} type="file" accept=".csv,text/csv" onChange={invalidate} /></label>
          <label>Correction CSV <input ref={correctionFile} type="file" accept=".csv,text/csv" onChange={invalidate} /></label>
          <label><input type="checkbox" checked={aliases} onChange={(event) => { setAliases(event.target.checked); invalidate(); }} />Map documented aliases: exam code, exam date, start time, end time, venue</label>
          <details><summary>Expected schema v1</summary><p>Use the downloadable template. UTF-8, 1 MiB and 500 rows per notice. Required columns: {samples.template.trim()}. Times use Asia/Kolkata, dates YYYY-MM-DD, times HH:MM, sections A|B or *. Patch blanks inherit. A patch needs base_notice_id and a greater revision.</p></details>
          <button disabled={busy} onClick={() => { void loadFiles(); }}>Compare local notices</button>
        </section>
        {busy && <p role="status">Reading notices…</p>}
        {error && <p role="alert">{error}</p>}
        <button onClick={() => { invalidate(); setPair(null); if (originalFile.current) originalFile.current.value = ''; if (correctionFile.current) correctionFile.current.value = ''; }}>Reset files</button>
        {pair && <><p role="status">{stale || busy || error ? 'Previous result — import not confirmed. Export unavailable.' : 'Current comparison'}</p><div ref={resultPanel} tabIndex={-1} inert={stale || busy || !!error}>
          <ComparisonView key={`${pair[0].digest}:${pair[1].digest}`} base={pair[0]} correction={pair[1]} />
          </div><details><summary>Source circulars</summary><h2>Source circulars</h2><p>Digests identify file bytes, not issuer authenticity. Exact physical CSV lines follow.</p>
          {pair.map((notice) => <section key={notice.digest} aria-label={`Notice ${notice.id}`}>
            <h3>{notice.id} · revision {notice.revision} · {notice.mode}</h3>
            {notice.rows.map((row, index) => <details key={index} open={row.errors.length > 0}>
              <summary>{row.values.title || row.values.exam_id} · lines {row.sources[0]?.lineStart}–{row.sources[0]?.lineEnd}</summary>
              <pre>{row.sources[0]?.original}</pre>
              {row.errors.map((issue) => <p role="alert" key={issue}>{issue}</p>)}
              <dl>{Object.values(row.sources[0]?.cells ?? {}).map((cell) => <div key={cell.column}><dt>{cell.column}</dt><dd>{cell.raw || '(omitted)'}{cell.raw !== cell.normalized && <span> → normalized: {cell.normalized}</span>}</dd></div>)}</dl>
            </details>)}
          </section>)}
        </details></>}
      </main>
    </div>
  );
}
