import { validateValues } from './csv';
import { fields } from './types';
import type { Comparison, ComparisonCase, FieldChange, Notice, NoticeRow, ReviewDecisions, Values } from './types';

function context(v: Values): readonly string[] { return [v.dataset ?? '', v.term ?? '', v.branch ?? '', v.semester ?? '', v.sections ?? '', v.exam_id ?? '']; }
export function sittingKey(v: Values): string { return JSON.stringify([...context(v), v.sitting_id ?? '']); }
function semantic(row: NoticeRow): string { return JSON.stringify(Object.entries(row.values).filter(([, value]) => value !== '').sort(([a], [b]) => a.localeCompare(b))); }
function combine(rows: readonly NoticeRow[]): NoticeRow {
  const first = rows[0];
  if (!first) throw new Error('Cannot combine an empty row group.');
  return Object.freeze({ values: first.values, sources: Object.freeze(rows.flatMap((row) => row.sources)), errors: Object.freeze([...new Set(rows.flatMap((row) => row.errors))]) });
}
function group(rows: readonly NoticeRow[], key: (row: NoticeRow) => string): ReadonlyMap<string, readonly NoticeRow[]> {
  const map = new Map<string, NoticeRow[]>();
  for (const row of rows) { const id = key(row); map.set(id, [...(map.get(id) ?? []), row]); }
  return map;
}
function conflicting(rows: readonly NoticeRow[]): boolean { return new Set(rows.map(semantic)).size > 1; }
function makeCase(key: string, state: ComparisonCase['state'], before: NoticeRow | null, after: NoticeRow | null, reason: string, match: ComparisonCase['match'], changes: readonly FieldChange[] = []): ComparisonCase {
  return Object.freeze({ key, state, before, after, reason, match, changes: Object.freeze(changes), sources: Object.freeze([...(before?.sources ?? []), ...(after?.sources ?? [])]) });
}
function resolveKey(row: NoticeRow, base: readonly NoticeRow[]): string {
  if (row.values.sitting_id) return sittingKey(row.values);
  const candidates = base.filter((b) => JSON.stringify(context(b.values)) === JSON.stringify(context(row.values)));
  const keys = [...new Set(candidates.map((b) => sittingKey(b.values)))];
  return keys.length === 1 && keys[0] ? keys[0] : sittingKey(row.values);
}
export function compareNotices(base: Notice, correction: Notice): Comparison {
  const baseGroups = group(base.rows, (row) => sittingKey(row.values));
  const incomingGroups = group(correction.rows, (row) => resolveKey(row, base.rows));
  const cases: ComparisonCase[] = [];
  const replay = base.digest === correction.digest && base.id === correction.id && base.revision === correction.revision;
  const wrongRevision = correction.baseId !== base.id || correction.revision <= base.revision || correction.id === base.id;
  const wrongContext = base.rows[0]?.values.dataset !== correction.rows[0]?.values.dataset || base.rows[0]?.values.term !== correction.rows[0]?.values.term;
  for (const key of new Set([...baseGroups.keys(), ...incomingGroups.keys()])) {
    const oldRows = baseGroups.get(key) ?? [], newRows = incomingGroups.get(key) ?? [];
    const before = oldRows.length ? combine(oldRows) : null;
    const supplied = newRows.length ? combine(newRows) : null;
    if (base.mode !== 'full') {
      cases.push(makeCase(key, 'withheld', before, supplied, 'The baseline must be a complete notice or an accepted revision, not an unapplied patch.', 'none')); continue;
    }
    if (conflicting(oldRows) || conflicting(newRows)) {
      cases.push(makeCase(key, 'withheld', before, supplied, 'Conflicting duplicate rows. Supply one consistent source.', 'none')); continue;
    }
    if (before?.errors.length || supplied?.errors.length) {
      cases.push(makeCase(key, 'withheld', before, supplied, [...(before?.errors ?? []), ...(supplied?.errors ?? [])].join(' '), 'none')); continue;
    }
    if (replay) {
      cases.push(makeCase(key, 'unchanged', before, before, 'Identical notice already applied; no repeated edit.', 'stable identity')); continue;
    }
    if (!supplied) {
      cases.push(makeCase(key, correction.mode === 'patch' ? 'unchanged' : 'withheld', before, before, correction.mode === 'patch' ? 'Omitted from patch; prior sitting preserved.' : 'Absent from full replacement; absence is not cancellation. Clarify the source.', 'stable identity')); continue;
    }
    if (wrongRevision || wrongContext) {
      cases.push(makeCase(key, 'withheld', before, supplied, 'Wrong base reference, dataset or term; stale, reversed or contradictory revision. Nothing applied.', 'none')); continue;
    }
    if (!before && (!supplied.values.sitting_id || supplied.values.action === 'cancel')) {
      cases.push(makeCase(key, 'withheld', before, supplied, 'No unique existing sitting matches. Cancellation or omitted sitting requires an exact baseline.', 'none')); continue;
    }
    // A different cohort scope for the same sitting requires clarification, not an inferred new exam.
    const scopeConflict = !before && base.rows.some((row) => row.values.dataset === supplied.values.dataset && row.values.term === supplied.values.term && row.values.exam_id === supplied.values.exam_id && row.values.sitting_id === supplied.values.sitting_id);
    if (scopeConflict) {
      cases.push(makeCase(key, 'withheld', before, supplied, 'Cohort scope differs from the existing sitting. Clarify applicability.', 'none')); continue;
    }
    const mismatch = fields.find((field) => supplied.values[`prior_${field}`] && supplied.values[`prior_${field}`] !== before?.values[field]);
    if (mismatch) {
      cases.push(makeCase(key, 'withheld', before, supplied, `Stale prior_${mismatch}: does not match the selected baseline.`, 'stable identity')); continue;
    }
    const match = before ? (supplied.values.sitting_id ? 'stable identity' : 'unique exact context') : 'new identity';
    if (supplied.values.action === 'cancel') {
      cases.push(makeCase(key, 'cancelled', before, supplied, 'Explicit cancellation matched to an existing sitting; review required.', match)); continue;
    }
    const values: Record<string, string> = correction.mode === 'patch' && before ? { ...before.values } : { ...supplied.values };
    for (const [field, value] of Object.entries(supplied.values)) if (value !== '' || correction.mode === 'full') values[field] = value;
    if (!values.sitting_id && before) values.sitting_id = before.values.sitting_id ?? '';
    const errors = validateValues(values, true);
    const after: NoticeRow = Object.freeze({ values: Object.freeze(values), sources: Object.freeze([...(before?.sources ?? []), ...supplied.sources]), errors: Object.freeze(errors) });
    if (errors.length) {
      cases.push(makeCase(key, 'withheld', before, after, errors.join(' '), match)); continue;
    }
    const changes: FieldChange[] = fields.filter((field) => (before?.values[field] ?? '') !== (after.values[field] ?? '')).map((field) => Object.freeze({ field, previous: before?.values[field] ?? '', proposed: after.values[field] ?? '', evidence: supplied.sources, reason: `Explicit ${correction.mode} value from ${correction.id}.` }));
    cases.push(makeCase(key, changes.length || !before ? 'proposed' : 'unchanged', before, after, changes.length || !before ? 'Supported source edit; review before confirmation.' : 'No changed sitting fields.', match, changes));
  }
  return Object.freeze({ pairKey: `${base.digest}:${correction.digest}`, base, correction, cases: Object.freeze(cases) });
}
export function reviewCase(result: Comparison, item: ComparisonCase, decisions: ReviewDecisions): ComparisonCase {
  const choice = decisions.pairKey === result.pairKey ? decisions.choices[item.key] : undefined;
  if (!choice || (item.state !== 'proposed' && item.state !== 'cancelled')) return item;
  return Object.freeze({ ...item, state: choice === 'accept' && item.state === 'cancelled' ? 'cancelled' : 'reviewed', after: choice === 'skip' ? item.before : item.after, reason: choice === 'skip' ? 'Student skipped this suggestion; prior sitting retained.' : 'Student reviewed a source-supported change. This does not authenticate the issuer.' });
}
export interface ReviewedSnapshot { readonly rows: readonly NoticeRow[]; readonly unresolved: readonly string[]; readonly cancellations: readonly string[] }
export function reviewedSnapshot(result: Comparison, decisions: ReviewDecisions): ReviewedSnapshot {
  const rows: NoticeRow[] = [], unresolved: string[] = [], cancellations: string[] = [];
  for (const item of result.cases) {
    const reviewed = reviewCase(result, item, decisions);
    const choice = decisions.pairKey === result.pairKey ? decisions.choices[item.key] : undefined;
    if (reviewed.state === 'withheld' || reviewed.state === 'proposed' || (reviewed.state === 'cancelled' && !choice)) unresolved.push(item.key);
    else if (reviewed.state === 'cancelled') cancellations.push(item.key);
    else if (reviewed.after) rows.push(reviewed.after);
  }
  return Object.freeze({ rows: Object.freeze(rows), unresolved: Object.freeze(unresolved), cancellations: Object.freeze(cancellations) });
}
export function acceptRevision(result: Comparison, decisions: ReviewDecisions): Notice {
  const snapshot = reviewedSnapshot(result, decisions);
  if (snapshot.unresolved.length) throw new Error('Resolve withheld records and review all suggestions before accepting a complete revision.');
  return Object.freeze({ ...result.correction, mode: 'full', rows: snapshot.rows });
}
