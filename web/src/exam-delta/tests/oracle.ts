import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
interface OracleClash { readonly key: string; readonly start: number; readonly end: number; readonly minutes: number; readonly type: string; readonly section: string }
export interface OracleEvent { readonly uid: string; readonly sequence: number; readonly start: string; readonly end: string; readonly location: string }
export function oracle(payload: unknown): { cases: readonly (readonly OracleClash[])[]; calendars: readonly (readonly OracleEvent[])[] } {
 return JSON.parse(execFileSync('uv', ['run', '--no-sync', 'python', 'scripts/verify_exam_delta.py'], { cwd: resolve(import.meta.dirname, '../../../..'), input: JSON.stringify(payload), encoding: 'utf8' })) as { cases: readonly (readonly OracleClash[])[]; calendars: readonly (readonly OracleEvent[])[] };
}
