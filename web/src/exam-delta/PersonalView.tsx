import { samples } from './samples';
import { parseLabs } from './csv';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { applies, conflictDelta, conflicts, interval, project, replay } from './impact';
import type { StudentContext } from './impact';
import { reviewCase, reviewedSnapshot, sittingKey } from './compare';
import type { Comparison, ReviewDecisions, Values } from './types';
import { calendarSnapshot } from './calendar';
interface Props { readonly result: Comparison; readonly decisions: ReviewDecisions }
export function PersonalView({ result, decisions }: Props): ReactNode {
  const [section, setSection] = useState('A');
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [mode, setMode] = useState<'real' | 'time' | 'room'>('real');
  const [focus, setFocus] = useState('');
  const [approval, setApproval] = useState('');
  const first = result.base.rows[0]?.values ?? {};
  const context: StudentContext = { dataset: first.dataset ?? '', term: first.term ?? '', branch: first.branch ?? '', semester: first.semester ?? '', section, sittings: selected };
  const snapshot = reviewedSnapshot(result, decisions);
  const labs: readonly Values[] = first.dataset === 'SYNTHETIC-CAMPUS' ? parseLabs(samples.labs) : [];
  const proposed = result.cases.map((c) => reviewCase(result, c, decisions)).filter((c) => c.state !== 'withheld' && c.state !== 'cancelled').flatMap((c) => c.after ? [c.after] : []);
  const rows = replay(result, proposed, focus, mode);
  const axisItems = project([...result.base.rows.filter((r) => sittingKey(r.values) === focus), ...rows.filter((r) => sittingKey(r.values) === focus)], labs, context);
  const axisStart = Math.min(...axisItems.map((i) => interval(i.values)[0]));
  const axisEnd = Math.max(...axisItems.map((i) => interval(i.values)[1]));
  const before = conflicts(project(result.base.rows, labs, context)), after = conflicts(project(rows, labs, context));
  const deltas = conflictDelta(before, after);
  const uncertain = result.cases.filter((c) => c.state === 'withheld' && [c.before, c.after].some((r) => r && applies(r.values, context) && selected.includes(sittingKey(r.values))));
  const binding = JSON.stringify([result.pairKey, context, decisions]);
  const exportResult = calendarSnapshot(result, decisions, context, new Date());
  function reset(): void { setMode('real'); setFocus(''); setApproval(''); }
  return <section aria-label="Personal impact"><h2>Your exam changes · Asia/Kolkata</h2>
    <p>{context.branch} · term {context.term} · semester {context.semester}</p>
    <label>Section <input value={section} onChange={(e) => { setSection(e.target.value); reset(); }} /></label>
    {result.cases.map((c) => { const v = (c.before ?? c.after)?.values; return v && <label key={c.key}><input type="checkbox" checked={selected.includes(c.key)} onChange={(e) => { setSelected(e.target.checked ? [...selected, c.key] : selected.filter((k) => k !== c.key)); reset(); }} />{v.paper_code} / {v.sitting_id} · sections {v.sections}</label>; })}
    <p>{labs.length ? 'Synthetic lab fixture loaded for this synthetic dataset.' : 'No personal lab schedule loaded. Exam-only conflicts; this cannot establish an all clear for your other commitments.'}</p>
    <p>{deltas.filter((c) => c.state === 'new').length} new conflicts · {uncertain.length} unresolved selected sittings. Proposed source changes shown before review.</p>
    {deltas.map((d) => { const c = d.after ?? d.before; return c && <article key={d.key}><p>{d.state}: {c.left.values.title} / {c.right.values.title} · {c.minutes} overlap minutes · {new Date(c.start).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' })}–{new Date(c.end).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })}</p><button onClick={() => { setFocus(c.left.kind === 'exam' ? c.left.key : c.right.key); setMode('real'); setApproval(''); }}>Why this clash?</button></article>; })}
    {focus && <div><h3>Why this clash?</h3><p>Shared campus time axis · each bar uses the same day and hour scale. Replay is hypothetical; other changes stay in place.</p>{axisItems.map((v, i) => <div key={i}><span>{i === 0 ? 'Original' : 'Revised / lab'} {v.values.title}: {v.values.start}–{v.values.end}, room {v.values.room}</span><div style={{ position: 'relative', height: 12, background: '#ddd' }}><span style={{ position: 'absolute', height: 12, background: '#284db0', left: `${String((interval(v.values)[0] - axisStart) / (axisEnd - axisStart) * 100)}%`, width: `${String((interval(v.values)[1] - interval(v.values)[0]) / (axisEnd - axisStart) * 100)}%` }} /></div></div>)}<button onClick={() => { setMode('time'); setApproval(''); }}>Undo the time change only</button><button onClick={() => { setMode('room'); setApproval(''); }}>Undo the room change only</button><button onClick={reset}>Reset replay</button><p>{mode === 'real' ? 'Real comparison' : 'Hypothetical preview'} · remaining overlap: {after.reduce((sum, c) => sum + c.minutes, 0)} minutes. Multiple contributing edits may remain.</p></div>}
    <h3>Review replacement calendar</h3><p>Verified exam snapshot only. Importing does not guarantee updates or deletion of old entries. Test in a separate calendar; reconcile cancellations manually.</p>
    <pre>{exportResult.summary}</pre>
    {snapshot.rows.filter((r) => applies(r.values, context) && selected.includes(sittingKey(r.values))).map((r) => <p key={sittingKey(r.values)}>{r.values.title}: {r.values.date} {r.values.start}–{r.values.end}, room {r.values.room}</p>)}
    <label><input type="checkbox" checked={approval === binding} onChange={(e) => { setApproval(e.target.checked ? binding : ''); }} />I reviewed this selected replacement snapshot</label>
    <button disabled={mode !== 'real' || approval !== binding || !exportResult.ics} onClick={() => { if (!exportResult.ics) return; const url = URL.createObjectURL(new Blob([exportResult.ics], { type: 'text/calendar;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'exam-delta-replacement.ics'; link.click(); URL.revokeObjectURL(url); }}>Download replacement calendar</button>
    <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(exportResult.summary)}`} download="exam-delta-change-record.txt">Save printable change record</a>
  </section>;
}
