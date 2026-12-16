import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { ComparisonCase } from './types';
import { fields } from './types';
interface Props { readonly item: ComparisonCase }
export function SourceProof({ item }: Props): ReactNode {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return <><button ref={trigger} onClick={() => { dialog.current?.showModal(); }}>Show both sources · {item.before?.values.paper_code ?? item.after?.values.paper_code}</button>
    <dialog ref={dialog} aria-label="Source proof" onClose={() => { trigger.current?.focus(); }}>
      <div className="proof"><h2>Local comparison proof</h2><p>Unofficial · original spelling and physical CSV lines</p>
        <div className="source-previews">{(['Original', 'Revised'] as const).map((label, i) => {
          const row = i === 0 ? item.before : item.after;
          const source = row?.sources.at(i === 0 ? 0 : -1);
          return <section key={label}><h3>{label} · {source?.noticeId}</h3><p>Lines {source?.lineStart}–{source?.lineEnd}</p><pre>{source?.original ?? 'No supporting row supplied.'}</pre>
            <dl>{fields.map((field) => <div key={field}><dt>{field}</dt><dd>{item.changes.some((change) => change.field === field) ? <mark>{source?.cells[field]?.raw || '(omitted)'}</mark> : source?.cells[field]?.raw || '(omitted)'}{i === 1 && !source?.cells[field]?.normalized && item.before && <span> Inherited from {item.before.sources[0]?.noticeId} line {item.before.sources[0]?.lineStart}; correction left it unchanged: {item.before.values[field]}</span>}</dd></div>)}</dl>
          </section>;
        })}</div>
      </div><button onClick={() => { window.print(); }}>Print selected proof</button><button onClick={() => { dialog.current?.close(); }}>Close sources</button>
    </dialog></>;
}
