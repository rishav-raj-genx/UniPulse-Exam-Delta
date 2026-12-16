import { SourceProof } from './SourceProof';
import { PersonalView } from './PersonalView';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { compareNotices, reviewCase, reviewedSnapshot } from './compare';
import { clarificationText } from './clarification';
import type { Notice, ReviewDecisions } from './types';
interface ComparisonViewProps { readonly base: Notice; readonly correction: Notice }
export function ComparisonView({ base, correction }: ComparisonViewProps): ReactNode {
  const result = compareNotices(base, correction);
  const [decisions, setDecisions] = useState<ReviewDecisions>({ pairKey: result.pairKey, choices: {} });
  const [clipboardStatus, setClipboardStatus] = useState('');
  const [clarification, setClarification] = useState('');
  const snapshot = reviewedSnapshot(result, decisions);
  function choose(key: string, choice: 'accept' | 'skip'): void {
    setDecisions((current) => ({ pairKey: result.pairKey, choices: { ...(current.pairKey === result.pairKey ? current.choices : {}), [key]: choice } }));
  }
  async function copy(text: string): Promise<void> {
    setClarification(text); setClipboardStatus('');
    try { await navigator.clipboard.writeText(text); setClipboardStatus('Clarification copied. Nothing was sent.'); }
    catch { setClipboardStatus('Clipboard unavailable. Select and copy the clarification text below.'); }
  }
  return <section aria-label="Comparison review">
    <PersonalView result={result} decisions={decisions} autoSelect />
    <h2>Review the source-supported changes</h2>
    <h3>What needs checking</h3><p>{snapshot.rows.length} reviewed or unchanged sittings · {snapshot.unresolved.length} awaiting review or clarification · {snapshot.cancellations.length} reviewed cancellations</p>
    <p>Unofficial comparison. Reviewing a change does not authenticate its issuer. A withheld sitting stays out of a confirmed export.</p>
    {result.cases.map((item) => {
      const reviewed = reviewCase(result, item, decisions);
      const row = reviewed.after ?? reviewed.before;
      const content = <article id={`proof-${encodeURIComponent(item.key)}`} key={item.key} className="comparison-case" aria-label={`Case ${row?.values.exam_id ?? ''}`}>
        <SourceProof item={item} /><h3>{row?.values.title} · {row?.values.exam_id} / {row?.values.sitting_id || 'unspecified sitting'}</h3>
        <p><strong>{reviewed.state}</strong> · {item.match}</p>
        <p>{reviewed.reason}</p>
        {item.state === 'withheld' && item.before && <p>Last seen: {item.before.values.date} {item.before.values.start}–{item.before.values.end}, room {item.before.values.room}. Withheld from confirmation.</p>}
        {item.changes.length > 0 && <dl>{item.changes.map((change) => <div key={change.field}>
          <dt>{change.field}</dt><dd>{change.previous || '(new)'} → {change.proposed || '(empty)'} · {change.evidence.map((source) => `${source.noticeId} lines ${String(source.lineStart)}–${String(source.lineEnd)}`).join('; ')}</dd>
        </div>)}</dl>}
        <details><summary>Field evidence and inherited values</summary>
          {(['paper_code', 'title', 'date', 'weekday', 'start', 'end', 'end_date', 'room'] as const).map((field) => {
            const source = item.after?.sources.at(-1), supplied = source?.cells[field]?.normalized;
            const changed = item.changes.find((c) => c.field === field);
            return <p key={field}>{field}: {row?.values[field] || '(not supplied)'} · {changed ? `${source?.noticeId ?? ''} line ${String(source?.lineStart ?? '')}, column ${field}` : item.before && !supplied ? `inherited from ${item.before.sources[0]?.noticeId ?? ''} line ${String(item.before.sources[0]?.lineStart ?? '')}; correction left it unchanged` : 'unchanged in supplied source'}</p>;
          })}
        </details>
        {item.state === 'withheld' ? <button onClick={() => { void copy(clarificationText(item)); }}>Copy clarification</button> : (item.state === 'proposed' || item.state === 'cancelled') && <>
          <button onClick={() => { choose(item.key, 'accept'); }}>Review {item.state === 'cancelled' ? 'cancellation' : 'change'}</button>
          <button onClick={() => { choose(item.key, 'skip'); }}>Skip suggestion</button>
        </>}
      </article>;
      return item.state === 'unchanged' ? <details key={item.key}><summary>Still valid · 1 sitting · {row?.values.title}</summary>{content}</details> : content;
    })}

    {clarification && <label>Clarification text<textarea readOnly rows={5} value={clarification} /></label>}
    {clipboardStatus && <p role="status">{clipboardStatus}</p>}
  </section>;
}
