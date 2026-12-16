export const fields = ['paper_code', 'title', 'date', 'weekday', 'start', 'end', 'end_date', 'room'] as const;
export type MutableField = typeof fields[number];
export type Values = Readonly<Record<string, string>>;
export interface CellEvidence {
  readonly column: string;
  readonly raw: string;
  readonly normalized: string;
}
export interface SourceRow {
  readonly noticeId: string;
  readonly digest: string;
  readonly lineStart: number;
  readonly lineEnd: number;
  readonly original: string;
  readonly cells: Readonly<Record<string, CellEvidence>>;
}
export interface NoticeRow {
  readonly values: Values;
  readonly sources: readonly SourceRow[];
  readonly errors: readonly string[];
}
export interface Notice {
  readonly id: string;
  readonly mode: 'full' | 'patch';
  readonly baseId: string;
  readonly revision: number;
  readonly digest: string;
  readonly rows: readonly NoticeRow[];
  readonly text: string;
}
export type ChangeState = 'unchanged' | 'proposed' | 'reviewed' | 'withheld' | 'cancelled';
export interface FieldChange {
  readonly field: MutableField;
  readonly previous: string;
  readonly proposed: string;
  readonly evidence: readonly SourceRow[];
  readonly reason: string;
}
export interface ComparisonCase {
  readonly key: string;
  readonly state: ChangeState;
  readonly before: NoticeRow | null;
  readonly after: NoticeRow | null;
  readonly sources: readonly SourceRow[];
  readonly changes: readonly FieldChange[];
  readonly reason: string;
  readonly match: 'stable identity' | 'unique exact context' | 'new identity' | 'none';
}
export interface Comparison {
  readonly pairKey: string;
  readonly base: Notice;
  readonly correction: Notice;
  readonly cases: readonly ComparisonCase[];
}
export interface ReviewDecisions {
  readonly pairKey: string;
  readonly choices: Readonly<Record<string, 'accept' | 'skip'>>;
}
