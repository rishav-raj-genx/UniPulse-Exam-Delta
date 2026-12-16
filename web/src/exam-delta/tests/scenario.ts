import { compareNotices } from '../compare';
import { parseNotice } from '../csv';
import { samples } from '../samples';
import type { Values } from '../types';
export async function scenario() {
  const [base, correction] = await Promise.all([samples.original, samples.corrected].map((s) => parseNotice(new TextEncoder().encode(s))));
  if (!base || !correction) throw new Error('Missing fixtures');
  const result = compareNotices(base, correction), item = result.cases.find((c) => c.changes.some((f) => f.field === 'start'));
  if (!item?.after || !item.before) throw new Error('Missing change');
  const context = { dataset: item.before.values.dataset ?? '', term: item.before.values.term ?? '', branch: 'CSE_AIML', semester: '3', section: 'A', sittings: [item.key] };
  const lab: Values = { ...item.before.values, lab_id: 'lab', sections: 'A', start: '10:00', end: '11:00' };
  return { result, item, context, lab, rows: [item.after] };
}
