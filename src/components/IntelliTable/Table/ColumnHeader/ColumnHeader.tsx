import { useRef, useState } from 'react';
import Popover from '../../Popover/Popover';
import FilterPanel from '../../FilterPanel/FilterPanel';
import { useTableApi } from '../../context';
import { useSort } from '@/hooks/useSort';
import { cells } from '../../IntelliCell/Cells';
import type { ColumnMeta } from '@/types/column';
import styles from './ColumnHeader.module.css';

interface Props {
  column: ColumnMeta;
  last: boolean;
  movable: { left: boolean; right: boolean };
  focusable: boolean;
  onMove: (by: number) => void;
}

export default function ColumnHeader({ column, last, movable, focusable, onMove }: Props) {
  const { state, dispatch, select } = useTableApi();
  const { sort, setSort, toggleSort } = useSort(state.view.sort, (next) =>
    dispatch({ type: 'view', view: { sort: next } }),
  );
  const [menu, setMenu] = useState<'menu' | 'filter' | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const dir = sort?.key === column.key ? sort.dir : null;
  const stock = column.key === 'stock';

  const close = (reason?: 'outside' | 'escape') => {
    setMenu(null);
    if (reason === 'escape') ref.current?.focus();
  };
  const item = (label: string, run: () => void, disabled = false) => (
    <button type="button" className={styles.item} disabled={disabled}
      onClick={() => {
        run();
        setMenu(null);
        ref.current?.focus();
      }}>
      {label}
    </button>
  );

  return (
    <div
      ref={ref}
      role="columnheader"
      data-col={column.key}
      aria-sort={dir ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`${styles.header} ${stock ? styles.stock : ''} ${cells[column.type].align === 'right' ? styles.right : ''}`}
      style={{ width: column.width, flexGrow: last ? 1 : 0 }}
      tabIndex={focusable ? 0 : -1}
      onFocus={(e) => e.target === e.currentTarget && select({ row: null, col: column.key })}
      onClick={() => toggleSort(column.key)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          e.stopPropagation();
          setMenu('menu');
        }
      }}
    >
      <span className={styles.label}>
        {column.header}
        {dir && <span aria-hidden="true">{dir === 'asc' ? '↑' : '↓'}</span>}
      </span>
      <button type="button" tabIndex={-1} className={styles.more} aria-label={`${column.header} menu`}
        aria-expanded={menu !== null}
        onClick={(e) => {
          e.stopPropagation();
          setMenu(menu ? null : 'menu');
        }}>
        ▾
      </button>
      {menu && (
        <Popover anchor={ref.current} label={menu === 'menu' ? `${column.header} column` : `Filter ${column.header}`}
          width={220} onClose={close}>
          {menu === 'menu' ? (
            <div className={styles.menu} ref={(el) => el?.querySelector('button')?.focus()}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Escape') return close('escape');
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
                e.preventDefault();
                const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')];
                const at = all.indexOf(document.activeElement as HTMLButtonElement);
                all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
              }}>
              {item('Sort ascending', () => setSort({ key: column.key, dir: 'asc' }))}
              {item('Sort descending', () => setSort({ key: column.key, dir: 'desc' }))}
              {item('Shelf order', () => setSort(null), !sort)}
              <button type="button" className={styles.item} onClick={() => setMenu('filter')}>Filter…</button>
              {item('Move left', () => onMove(-1), !movable.left)}
              {item('Move right', () => onMove(1), !movable.right)}
              {item('Hide', () => dispatch({ type: 'view', view: { cols: state.view.cols.filter((k) => k !== column.key) } }), stock)}
            </div>
          ) : (
            <div onKeyDown={(e) => e.key !== 'Escape' && e.stopPropagation()}>
              <FilterPanel column={column} />
            </div>
          )}
        </Popover>
      )}
    </div>
  );
}
