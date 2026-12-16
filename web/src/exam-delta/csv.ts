import type { CellEvidence, Notice, NoticeRow, SourceRow, Values } from './types';

export class CsvError extends Error { override name = 'CsvError'; }
export const MAX_BYTES = 1_048_576;
const required = ['schema_version', 'dataset', 'notice_id', 'mode', 'base_notice_id', 'revision', 'timezone', 'term', 'branch', 'semester', 'sections', 'exam_id', 'sitting_id', 'paper_code', 'title', 'date', 'start', 'end', 'room', 'action'];
const optional = ['weekday', 'end_date', 'prior_paper_code', 'prior_title', 'prior_date', 'prior_weekday', 'prior_start', 'prior_end', 'prior_end_date', 'prior_room'];
export const headerAliases: Readonly<Record<string, string>> = { 'exam code': 'paper_code', 'exam date': 'date', 'start time': 'start', 'end time': 'end', 'venue': 'room' };
interface CsvRecord { readonly fields: readonly string[]; readonly start: number; readonly end: number; readonly original: string }
function records(text: string): readonly CsvRecord[] {
  const output: CsvRecord[] = [];
  let cells: string[] = [], value = '', quoted = false, closed = false, line = 1, start = 1, offset = 0;
  const finish = (position: number): void => {
    cells.push(value);
    if (cells.some((cell) => cell.trim() !== '')) output.push({ fields: cells, start, end: line, original: text.slice(offset, position) });
    if (output.length > 501) throw new CsvError('Maximum 500 data rows per notice.');
    cells = []; value = ''; closed = false;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { value += '"'; i++; } else { quoted = false; closed = true; }
      } else { value += ch; if (ch === '\n' || (ch === '\r' && text[i + 1] !== '\n')) line++; }
    } else if (ch === ',' || ch === '\n' || ch === '\r') {
      if (ch === ',') { cells.push(value); value = ''; closed = false; }
      else {
        finish(i);
        if (ch === '\r' && text[i + 1] === '\n') i++;
        line++; start = line; offset = i + 1;
      }
    } else if (ch === '"' && value === '' && !closed) quoted = true;
    else {
      if (closed || ch === '"') throw new CsvError(`Malformed quoting at line ${String(line)}.`);
      value += ch;
    }
  }
  if (quoted) throw new CsvError(`Unclosed quoted field beginning at line ${String(start)}.`);
  if (value !== '' || cells.length || closed) finish(text.length);
  return output;
}
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01' || value > '2200-12-31') return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
export function validateValues(v: Values, complete: boolean): readonly string[] {
  const errors: string[] = [];
  for (const [key, value] of Object.entries(v)) {
    if (value.length > (key === 'title' || key === 'prior_title' ? 240 : 100)) errors.push(`${key}: field too long.`);
    if (Array.from(value).some((char) => { const code = char.charCodeAt(0); return code === 127 || (code < 32 && ![9, 10, 13].includes(code)); })) errors.push(`${key}: unsupported control character.`);
  }
  for (const key of ['dataset', 'term', 'branch', 'sections', 'exam_id']) if (!v[key]) errors.push(`${key}: required.`);
  if (complete && !v.sitting_id) errors.push('sitting_id: required for a full notice.');
  if (!/^[1-8]$/.test(v.semester ?? '')) errors.push('semester: use 1–8.');
  if (v.branch !== 'CSE_AIML') errors.push('branch: this schema supports CSE_AIML.');
  if (v.sections !== '*' && !/^[A-Za-z0-9_-]+(?:\|[A-Za-z0-9_-]+)*$/.test(v.sections ?? '')) errors.push('sections: use A|B or explicit * for all sections.');
  if (!['upsert', 'cancel'].includes(v.action ?? '')) errors.push('action: use upsert or cancel.');
  if (complete && v.action !== 'cancel') for (const key of ['paper_code', 'title', 'date', 'start', 'end', 'room']) if (!v[key]) errors.push(`${key}: required for a full sitting.`);
  for (const key of ['date', 'end_date', 'prior_date', 'prior_end_date']) if (v[key] && !validDate(v[key])) errors.push(`${key}: invalid ISO date.`);
  for (const key of ['start', 'end', 'prior_start', 'prior_end']) if (v[key] && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v[key])) errors.push(`${key}: use 24-hour HH:MM.`);
  if (v.date && validDate(v.date) && v.weekday) {
    const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${v.date}T00:00:00Z`));
    if (day !== v.weekday) errors.push('weekday: disagrees with date; clarify the source.');
  }
  if (complete && v.action !== 'cancel' && v.date && v.start && v.end) {
    const start = Date.parse(`${v.date}T${v.start}:00+05:30`);
    const end = Date.parse(`${v.end_date || v.date}T${v.end}:00+05:30`);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) errors.push('interval: end must follow start; overnight requires explicit end_date.');
  }
  return errors;
}
function freezeRow(row: NoticeRow): NoticeRow {
  Object.freeze(row.values); Object.freeze(row.errors);
  for (const source of row.sources) {
    for (const cell of Object.values(source.cells)) Object.freeze(cell);
    Object.freeze(source.cells); Object.freeze(source);
  }
  Object.freeze(row.sources); return Object.freeze(row);
}
export async function parseNotice(input: Uint8Array, aliases: Readonly<Record<string, string>> = {}): Promise<Notice> {
  if (input.byteLength > MAX_BYTES) throw new CsvError('CSV exceeds 1 MiB. Split the notice.');
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(input); }
  catch { throw new CsvError('Invalid UTF-8. Save the CSV as UTF-8 and retry.'); }
  const digestBytes = await crypto.subtle.digest('SHA-256', new Uint8Array(input));
  const digest = Array.from(new Uint8Array(digestBytes), (b) => b.toString(16).padStart(2, '0')).join('');
  const data = records(text.replace(/^\uFEFF/u, ''));
  const head = data[0];
  if (!head || data.length < 2) throw new CsvError('Add at least one data row below the header.');
  const headers = head.fields.map((h) => {
    const name = h.trim().toLowerCase();
    const mapped = aliases[name];
    if (mapped && headerAliases[name] !== mapped) throw new CsvError(`Unsupported alias: ${name}.`);
    return mapped ?? name;
  });
  if (new Set(headers).size !== headers.length) throw new CsvError('Duplicate column headers after mapping.');
  for (const h of required) if (!headers.includes(h)) throw new CsvError(`Missing column: ${h}. Download the v1 template.`);
  for (const h of headers) if (![...required, ...optional].includes(h)) throw new CsvError(`Unknown column: ${h}. Use the documented schema or alias mapping.`);
  const rows = data.slice(1).map((record): NoticeRow => {
    if (record.fields.length !== headers.length) throw new CsvError(`Line ${String(record.start)}: expected ${String(headers.length)} columns.`);
    const values: Record<string, string> = {}, cells: Record<string, CellEvidence> = {};
    headers.forEach((column, index) => {
      const raw = record.fields[index] ?? '';
      const normalized = column === 'sections' ? [...new Set(raw.trim().split('|'))].sort().join('|') : raw.trim();
      values[column] = normalized; cells[column] = { column, raw, normalized };
    });
    const source: SourceRow = { noticeId: values.notice_id ?? '', digest, lineStart: record.start, lineEnd: record.end, original: record.original, cells };
    return freezeRow({ values, sources: [source], errors: validateValues(values, values.mode === 'full') });
  });
  const first = rows[0];
  if (!first) throw new CsvError('No data rows.');
  for (const row of rows) {
    for (const key of ['schema_version', 'notice_id', 'dataset', 'mode', 'base_notice_id', 'revision', 'timezone', 'term']) {
      if (row.values[key] !== first.values[key]) throw new CsvError(`${key}: inconsistent notice metadata at line ${String(row.sources[0]?.lineStart ?? 0)}.`);
    }
  }
  const v = first.values;
  if (v.schema_version !== '1' || v.timezone !== 'Asia/Kolkata' || !v.notice_id || !/^[1-9]\d{0,5}$/.test(v.revision ?? '') || (v.mode !== 'full' && v.mode !== 'patch')) throw new CsvError('Use schema 1, Asia/Kolkata, a notice_id, positive revision (up to 999999), and full or patch mode.');
  if (v.mode === 'patch' && !v.base_notice_id) throw new CsvError('A partial correction requires base_notice_id.');
  return Object.freeze({ id: v.notice_id, mode: v.mode, baseId: v.base_notice_id ?? '', revision: Number(v.revision), digest, rows: Object.freeze(rows), text });
}
export function parseText(text: string, aliases: Readonly<Record<string, string>> = {}): Promise<Notice> {
  return parseNotice(new TextEncoder().encode(text), aliases);
}

export function parseLabs(text: string): readonly Values[] {
  if (new TextEncoder().encode(text).length > MAX_BYTES) throw new CsvError('Lab CSV exceeds 1 MiB.');
  const parsed = records(text.replace(/^\uFEFF/, '')), header = parsed[0]?.fields;
  if (!header || new Set(header).size !== header.length) throw new CsvError('Lab CSV requires unique headers.');
  return parsed.slice(1).map((r) => {
    if (r.fields.length !== header.length) throw new CsvError('Lab row column count differs from header.');
    const values = Object.fromEntries(header.map((h, i) => [h, r.fields[i]?.trim() ?? '']));
    const errors = validateValues({ ...values, exam_id: values.lab_id ?? '', sitting_id: 'lab', paper_code: 'lab', action: 'upsert' }, true);
    if (values.timezone !== 'Asia/Kolkata' || !values.lab_id || errors.length) throw new CsvError(`Invalid lab row ${String(r.start)}: ${errors.join(' ')}`);
    return Object.freeze(values);
  });
}
