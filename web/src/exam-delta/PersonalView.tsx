import { samples } from './samples';
import { parseLabs } from './csv';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { applies, conflictDelta, conflicts, interval, project, replay } from './impact';
import type { StudentContext } from './impact';
import { reviewCase, reviewedSnapshot, sittingKey } from './compare';
import type { Comparison, ReviewDecisions, Values } from './types';
import { calendarSnapshot } from './calendar';
interface Props { readonly result: Comparison; readonly decisions: ReviewDecisions; readonly autoSelect?: boolean }
export function PersonalView({ result, decisions, autoSelect = false }: Props): ReactNode {
  const [labMode, setLabMode] = useState('sample');
  const [section, setSection] = useState('A');
  const [selected, setSelected] = useState<readonly string[]>(autoSelect ? result.cases.filter((c) => c.changes.length > 0 && c.state !== 'withheld').map((c) => c.key) : []);
  const [mode, setMode] = useState<'real' | 'time' | 'room'>('real');
  const [focus, setFocus] = useState('');
  const [approval, setApproval] = useState('');
  const first = result.base.rows[0]?.values ?? {};
  const context: StudentContext = { dataset: first.dataset ?? '', term: first.term ?? '', branch: first.branch ?? '', semester: first.semester ?? '', section, sittings: selected };
  const snapshot = reviewedSnapshot(result, decisions);
  const labs: readonly Values[] = labMode === 'sample' && first.dataset === 'SYNTHETIC-CAMPUS' ? parseLabs(samples.labs) : [];
  const proposed = result.cases.map((c) => reviewCase(result, c, decisions)).filter((c) => c.state !== 'withheld' && c.state !== 'cancelled').flatMap((c) => c.after ? [c.after] : []);
  const rows = replay(result, proposed, focus, mode);
  const axisItems = project([...result.base.rows.filter((r) => sittingKey(r.values) === focus), ...rows.filter((r) => sittingKey(r.values) === focus)], labs, context);
  const axisStart = Math.min(...axisItems.map((i) => interval(i.values)[0]));
  const axisEnd = Math.max(...axisItems.map((i) => interval(i.values)[1]));
  const before = conflicts(project(result.base.rows, labs, context)), after = conflicts(project(rows, labs, context));
  const deltas = conflictDelta(before, after);
  const realDeltas = conflictDelta(before, conflicts(project(proposed, labs, context)));
  const newClash = realDeltas.find((d) => d.state === 'new')?.after;
  const uncertain = result.cases.filter((c) => c.state === 'withheld' && [c.before, c.after].some((r) => r && applies(r.values, context) && selected.includes(sittingKey(r.values))));
  const covered = section.trim() !== '' && result.cases.some((c) => selected.includes(c.key) && [c.before, c.after].some((row) => row && applies(row.values, context)));
  const binding = JSON.stringify([result.pairKey, context, decisions]);
  const exportResult = calendarSnapshot(result, decisions, context, new Date());
  function reset(): void { setMode('real'); setFocus(''); setApproval(''); }
  return <section aria-label="Personal impact"><h2>Your exam changes · Asia/Kolkata</h2>
    <div className="decision" aria-live="polite"><h3>{newClash ? `${(newClash.left.kind === 'exam' ? newClash.left.values.title : newClash.right.values.title) ?? 'Exam'} now overlaps ${newClash.left.kind === 'lab' || newClash.right.kind === 'lab' ? 'your lab' : 'another exam'} by ${String(newClash.minutes)} minutes.` : selected.length > 0 && !covered ? 'Section coverage is unresolved. Confirm your section against the source.' : uncertain.length > 0 ? 'Selected records need clarification before a complete check.' : selected.length === 0 ? 'Select your exam sittings to check their impact.' : 'No new clashes in the loaded schedule.'}</h3><p>Only selected sittings and loaded labs are covered. Review unresolved records below.</p>{result.cases.filter((c) => selected.includes(c.key)).map((c) => <p key={c.key}>{c.after?.values.date} · {c.before?.values.start} → {c.after?.values.start} · {c.before?.values.room} → {c.after?.values.room}</p>)}</div>
    <p>{context.branch} · term {context.term} · semester {context.semester}</p>
    <div>{[...new Set(result.base.rows.flatMap((row) => (row.values.sections ?? '').split('|')))].filter((value) => value && value !== '*').map((value) => <button key={value} onClick={() => { setSection(value); reset(); }}>Section {value}</button>)}</div><label>Section <input value={section} onChange={(e) => { setSection(e.target.value); reset(); }} /></label>
    {result.cases.map((c) => { const v = (c.before ?? c.after)?.values; return v && <label key={c.key}><input type="checkbox" checked={selected.includes(c.key)} onChange={(e) => { setSelected(e.target.checked ? [...selected, c.key] : selected.filter((k) => k !== c.key)); reset(); }} />{v.paper_code} / {v.sitting_id} · sections {v.sections}</label>; })}
    <label>Lab fixture<select value={labMode} onChange={(e) => { setLabMode(e.target.value); reset(); }}><option value="sample">Synthetic labs (synthetic dataset only)</option><option value="none">No labs · exam-only check</option></select></label>
    <details><summary>Supporting lab CSV rows</summary><pre>{labs.length ? samples.labs : 'No lab source loaded.'}</pre></details>
    <p>{labs.length ? 'Synthetic lab fixture loaded for this synthetic dataset.' : 'No personal lab schedule loaded. Exam-only conflicts; this cannot establish an all clear for your other commitments.'}</p>
    <p>{deltas.filter((c) => c.state === 'new').length} new conflicts · {uncertain.length} unresolved selected sittings. Proposed source changes shown before review.</p>
    {deltas.map((d) => { const c = d.after ?? d.before; return c && <article key={d.key}><p>{d.state}: {c.left.values.title} / {c.right.values.title} · {c.minutes} overlap minutes · {new Date(c.start).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' })}–{new Date(c.end).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata' })}</p><button onClick={() => { setFocus(c.left.kind === 'exam' ? c.left.key : c.right.key); setMode('real'); setApproval(''); }}>Why this clash?</button></article>; })}
    {focus && <div><h3>Why this clash?</h3><p>Shared campus time axis · each bar uses the same day and hour scale. Replay is hypothetical; other changes stay in place.</p>{axisItems.map((v, i) => <div key={i}><span>{i === 0 ? 'Original' : 'Revised / lab'} {v.values.title}: {v.values.start}–{v.values.end}, room {v.values.room}</span><div style={{ position: 'relative', height: 12, background: '#ddd' }}><span style={{ position: 'absolute', height: 12, background: '#284db0', left: `${String((interval(v.values)[0] - axisStart) / (axisEnd - axisStart) * 100)}%`, width: `${String((interval(v.values)[1] - interval(v.values)[0]) / (axisEnd - axisStart) * 100)}%` }} /></div></div>)}<button onClick={() => { setMode('time'); setApproval(''); }}>Undo the time change only</button><button onClick={() => { setMode('room'); setApproval(''); }}>Undo the room change only</button><button onClick={reset}>Reset replay</button><p>{mode === 'real' ? 'Real comparison' : 'Hypothetical preview'} · remaining overlap: {after.reduce((sum, c) => sum + c.minutes, 0)} minutes. Multiple contributing edits may remain.</p></div>}
    <table><caption>Selected timetable · Asia/Kolkata</caption><thead><tr><th scope="col">Sitting / lab</th><th scope="col">Original</th><th scope="col">Revised</th></tr></thead><tbody>{result.cases.filter((c) => selected.includes(c.key)).map((c) => <tr key={c.key}><th scope="row"><a href={`#proof-${encodeURIComponent(c.key)}`}>{c.before?.values.title ?? c.after?.values.title} · evidence</a></th><td>{c.before?.values.date}<br />{c.before?.values.start}–{c.before?.values.end}</td><td>{c.after?.values.date}<br />{c.after?.values.start}–{c.after?.values.end}</td></tr>)}{labs.filter((lab) => applies(lab, context)).map((lab, i) => <tr key={i}><th scope="row">{lab.title} · unchanged</th><td colSpan={2}>{lab.date} · {lab.start}–{lab.end}</td></tr>)}</tbody></table>
    <h3>Review replacement calendar</h3><p>Verified exam snapshot only. Importing does not guarantee updates or deletion of old entries. Test in a separate calendar; reconcile cancellations manually.</p>
    <pre>{exportResult.summary}</pre>
    {snapshot.rows.filter((r) => applies(r.values, context) && selected.includes(sittingKey(r.values))).map((r) => <p key={sittingKey(r.values)}>{r.values.title}: {r.values.date} {r.values.start}–{r.values.end}, room {r.values.room}</p>)}
    <label><input type="checkbox" checked={approval === binding} onChange={(e) => { setApproval(e.target.checked ? binding : ''); }} />I reviewed this selected replacement snapshot</label>
    <button disabled={!covered || mode !== 'real' || approval !== binding || !exportResult.ics} onClick={() => { if (!exportResult.ics) return; const url = URL.createObjectURL(new Blob([exportResult.ics], { type: 'text/calendar;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = 'exam-delta-replacement.ics'; link.click(); URL.revokeObjectURL(url); }}>Download replacement calendar</button>
    <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(exportResult.summary)}`} download="exam-delta-change-record.txt">Save printable change record</a>
  </section>;
}
