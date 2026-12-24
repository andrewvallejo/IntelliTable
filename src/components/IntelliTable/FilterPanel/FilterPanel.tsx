import { useState } from 'react';
import { useTableApi } from '../context';
import { cells } from '../IntelliCell/Cells';
import { films } from '@/assets/films';
import { readNumber } from '@/utils/codecs';
import { readMonth } from '@/utils/view';
import type { ColumnMeta } from '@/types/column';
import type { Filter } from '@/types/table';
import list from '../IntelliCell/Cells/List.module.css';
import styles from './FilterPanel.module.css';

const tagOptions = [...new Set(films.flatMap((f) => f.goodFor))].sort().map((t) => ({ id: t, label: t }));
const yesNo = [{ id: '1', label: 'Cold stored' }, { id: '0', label: 'Not cold stored' }];

/** One column's filter. It applies as you type or tick. */
export default function FilterPanel({ column }: { column: ColumnMeta }) {
  const { state, dispatch } = useTableApi();
  const kind = cells[column.type].filterKind;
  const filter = state.view.filters.find((f) => f.key === column.key);

  const set = (next: Filter | null) => {
    const others = state.view.filters.filter((f) => f.key !== column.key);
    const at = state.view.filters.findIndex((f) => f.key === column.key);
    if (next) others.splice(at < 0 ? others.length : at, 0, next);
    dispatch({ type: 'view', view: { filters: others } });
  };

  if (kind === 'contains') {
    return (
      <input className={list.filter} autoFocus aria-label={`${column.header} contains`} placeholder="Contains…"
        value={filter?.kind === 'contains' ? filter.text : ''}
        onChange={(e) => set(e.target.value ? { key: column.key, kind, text: e.target.value } : null)} />
    );
  }

  if (kind === 'any') {
    const options = column.type === 'tags' ? tagOptions : column.type === 'boolean' ? yesNo : (column.options ?? []);
    const values = filter?.kind === 'any' ? filter.values : [];
    return (
      <div>
        {options.map((o, i) => (
          <label key={o.id} className={list.option}>
            <input type="checkbox" autoFocus={i === 0} checked={values.includes(o.id)}
              onChange={(e) => {
                const next = e.target.checked ? [...values, o.id] : values.filter((v) => v !== o.id);
                set(next.length ? { key: column.key, kind, values: next } : null);
              }} />
            {o.label}
          </label>
        ))}
      </div>
    );
  }

  return <Range column={column} filter={filter?.kind === 'range' ? filter : null} set={set} />;
}

function Range({ column, filter, set }: {
  column: ColumnMeta;
  filter: Extract<Filter, { kind: 'range' }> | null;
  set: (next: Filter | null) => void;
}) {
  const date = column.type === 'date';
  const show = (v?: string) => (v === undefined ? '' : date ? v.slice(0, 7) : v);
  const [from, setFrom] = useState(show(filter?.from));
  const [to, setTo] = useState(show(filter?.to));

  const read = (s: string) => {
    if (date) return readMonth(s);
    const n = readNumber(s);
    return n === null ? undefined : String(n);
  };
  const apply = (a: string, b: string) => {
    setFrom(a);
    setTo(b);
    const low = read(a);
    const high = read(b);
    set(low === undefined && high === undefined ? null : { key: column.key, kind: 'range', from: low, to: high });
  };

  const field = (label: string, value: string, change: (v: string) => void, first = false) => (
    <label className={styles.bound}>
      {label}
      <input className={list.filter} type={date ? 'month' : 'text'} inputMode={date ? undefined : 'decimal'}
        placeholder={date ? 'Mar 2027' : undefined}
        autoFocus={first} aria-label={`${column.header} ${label.toLowerCase()}`} value={value}
        onChange={(e) => change(e.target.value)} />
    </label>
  );

  return (
    <div className={styles.range}>
      {field('From', from, (v) => apply(v, to), true)}
      {field('To', to, (v) => apply(from, v))}
    </div>
  );
}
