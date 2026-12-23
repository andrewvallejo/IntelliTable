import { columns } from '@/columns';
import { useTableApi } from '../context';
import type { Sort, SortDirection } from '@/types/table';
import list from '../IntelliCell/Cells/List.module.css';
import styles from './SortPanel.module.css';

/** Shelf order, then every column with its two plain directions. */
export default function SortPanel({ onPick }: { onPick: (sort: Sort | null) => void }) {
  const { state } = useTableApi();
  const now = state.view.sort;

  return (
    <div>
      <button type="button" autoFocus={!now} aria-pressed={!now} className={list.option} onClick={() => onPick(null)}>
        <span className={list.check}>{now ? '' : '✓'}</span>
        Shelf order
      </button>
      {columns.map((column) => (
        <div key={column.key} className={styles.line} role="group" aria-label={column.header}>
          <span className={styles.column}>{column.header}</span>
          {(['asc', 'desc'] as SortDirection[]).map((dir, i) => {
            const on = now?.key === column.key && now.dir === dir;
            return (
              <button key={dir} type="button" autoFocus={on} aria-pressed={on}
                aria-label={`${column.header}, ${column.order[i]}`}
                className={on ? styles.on : styles.way}
                onClick={() => onPick({ key: column.key, dir })}>
                {column.order[i]}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
