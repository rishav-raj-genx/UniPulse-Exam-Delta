import { expect, test } from 'vitest';
import { conflicts } from '../impact';
import type { TimedItem } from '../impact';
import type { Values } from '../types';
import { oracle } from './oracle';
test('six supported timed scenarios match independent original engine', () => {
 const v: Values = { dataset: 'X', term: 'T', branch: 'CSE_AIML', semester: '3', sections: 'A|B', title: 'Synthetic', date: '2027-01-06', start: '10:00', end: '11:00' };
 const cases = [
  { section: 'A', start: '10:00', end: '11:00', date: '2027-01-06', end_date: '' },
  { section: 'B', start: '11:00', end: '12:00', date: '2027-01-06', end_date: '' },
  { section: 'A', start: '10:30', end: '12:00', date: '2027-01-06', end_date: '' },
  { section: 'A', start: '23:30', end: '01:00', date: '2027-01-06', end_date: '2027-01-07' },
  { section: 'A', start: '00:00', end: '00:30', date: '2027-01-07', end_date: '' },
  { section: 'B', start: '09:00', end: '10:00', date: '2027-01-06', end_date: '' },
 ].map((c, i) => ({ section: c.section, items: [{ key: 'exam', kind: 'exam', values: i === 3 || i === 4 ? { ...v, start: '23:00', end: '01:00', end_date: '2027-01-07' } : v }, { key: 'lab-instance-2027-01-06', kind: 'lab', values: { ...v, ...c } }] satisfies readonly TimedItem[] }));
 const actual = oracle({ cases });
 expect(actual.cases).toEqual(cases.map((c) => conflicts(c.items).map(({ key, start, end, minutes, type }) => ({ key, start, end, minutes, type, section: c.section }))));
});
