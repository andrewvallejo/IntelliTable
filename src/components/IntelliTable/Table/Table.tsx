import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import ColumnHeader from './ColumnHeader/ColumnHeader';
import Row from './Row/Row';
import { cells } from '../IntelliCell/Cells';
import { useTableApi } from '../context';
import { cellKey, seenText } from '@/utils/drafts';
import { useFlip } from '@/hooks/useFlip';
import type { ColumnMeta } from '@/types/column';
import type { Film } from '@/types/table';
import styles from './Table.module.css';

const GUTTER = 44;

const typingTypes = ['text', 'link', 'number', 'currency', 'progress'];

export default function Table({ rows, columns, onMoveColumn }: {
  rows: Film[];
  columns: ColumnMeta[];
  onMoveColumn: (key: string, by: number) => void;
}) {
  const { state, editing, setEditing, selected, select, commit, closeRow, dispatch, say } = useTableApi();
  const head = useRef<HTMLDivElement>(null);
  const width = GUTTER + columns.reduce((sum, c) => sum + c.width, 0);
  const grid = useRef<HTMLDivElement>(null);
  const order = columns.map((c) => c.key).join();
  useFlip(grid, '[role="row"][data-row]', rows.map((f) => f.id).join(), 'y', 240);
  useFlip(grid, '[role="gridcell"]:not([data-cell$=":stock"]), [role="columnheader"][data-col]:not([data-col="stock"])',
    order, 'x', 220);
  const reachable = selected && (selected.row === null || rows.some((f) => f.id === selected.row));
  const current = reachable ? selected : { row: rows[0]?.id ?? null, col: columns[0].key };
  const body = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const node = body.current;
    if (!node) return;
    const measure = () => setOverflow(node.scrollWidth > node.clientWidth + 1);
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [width]);

  const start = (film: Film, column: ColumnMeta, typed?: string) => {
    if (column.readOnly) return say(column.readOnly, cellKey(film.id, column.key));
    if (!cells[column.type].Editor) return;
    setEditing({ row: film.id, col: column.key, surface: 'grid', typed });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const role = target.getAttribute('role');
    if (role !== 'gridcell' && role !== 'columnheader') return;
    const mod = e.metaKey || e.ctrlKey;
    const x = Math.max(0, columns.findIndex((c) => c.key === current.col));
    const y = current.row === null ? -1 : rows.findIndex((f) => f.id === current.row);
    const go = (nx: number, ny: number) => {
      const col = columns[Math.max(0, Math.min(columns.length - 1, nx))].key;
      const row = ny < 0 ? null : rows[Math.min(rows.length - 1, ny)]?.id ?? null;
      select({ row, col }, true);
    };
    const column = columns[x];
    const film = rows[y];
    const act = () => e.preventDefault();

    if (e.altKey && current.row === null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      act();
      return onMoveColumn(column.key, e.key === 'ArrowLeft' ? -1 : 1);
    }
    if (e.key === 'ArrowUp') return act(), go(x, y - 1);
    if (e.key === 'ArrowDown') return act(), go(x, y + 1);
    if (film && column.type === 'rating' && e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      act();
      const now = Number(seenText(film, column.key, state.drafts)) || 0;
      return commit(film.id, column.key, String(Math.max(0, Math.min(5, now + (e.key === 'ArrowLeft' ? -1 : 1)))));
    }
    if (e.key === 'ArrowLeft') return act(), go(x - 1, y);
    if (e.key === 'ArrowRight') return act(), go(x + 1, y);
    if (e.key === 'Home') return act(), go(0, y);
    if (e.key === 'End') return act(), go(columns.length - 1, y);
    if (e.key === 'Tab' && !mod) {
      const next = x + (e.shiftKey ? -1 : 1);
      if (next >= 0 && next < columns.length) return act(), go(next, y);
      return;
    }
    if (e.key === 'Escape') {
      if (state.view.row) return act(), closeRow();
      select(null);
      return (target as HTMLElement).blur();
    }
    if (!film) return;

    if (e.key === 'Backspace' && mod) {
      act();
      return dispatch({ type: 'revert', key: cellKey(film.id, column.key) });
    }
    if (mod || e.altKey) return;

    if (column.type === 'boolean' && (e.key === ' ' || e.key === 'Enter')) {
      act();
      const on = seenText(film, column.key, state.drafts) === '1';
      return commit(film.id, column.key, on ? '0' : '1');
    }
    if (column.type === 'rating' && /^[0-5]$/.test(e.key)) return act(), commit(film.id, column.key, e.key);
    if (e.key === 'Enter' || e.key === 'F2') return act(), start(film, column);
    if (e.key.length !== 1 || e.key === ' ' || '\\/?'.includes(e.key)) return;

    // Typing starts the edit and the character is kept. A date input takes the
    // keystroke itself, so its editor has to exist before the default action.
    if (column.type === 'date') return start(film, column);
    act();
    if (typingTypes.includes(column.type) || column.options || column.type === 'tags') start(film, column, e.key);
    else start(film, column);
  };

  return (
    <div
      ref={grid}
      className={styles.table}
      role="grid"
      aria-label="The fridge"
      aria-rowcount={rows.length + 1}
      onKeyDown={onKeyDown}
      data-overflow={overflow || undefined}
    >
      <div className={styles.head} ref={head} role="rowgroup">
        <div className={styles.headRow} role="row" style={{ minWidth: width }}>
          <span className={styles.gutter} role="columnheader" aria-label="Frame" />
          {columns.map((column, i) => (
            <ColumnHeader
              key={column.key}
              column={column}
              last={i === columns.length - 1}
              movable={{ left: i > 1, right: i > 0 && i < columns.length - 1 }}
              focusable={current.row === null && current.col === column.key}
              onMove={(by) => onMoveColumn(column.key, by)}
            />
          ))}
        </div>
      </div>
      <div
        ref={body}
        className={styles.body}
        role="rowgroup"
        onScroll={(e) => {
          if (head.current) head.current.scrollLeft = e.currentTarget.scrollLeft;
        }}
      >
        {rows.map((film) => (
          <Row
            key={film.id}
            film={film}
            columns={columns}
            width={width}
            tabCol={current.row === film.id ? current.col : null}
            selectedCol={selected?.row === film.id ? selected.col : null}
            editingCol={editing?.surface === 'grid' && editing.row === film.id ? editing.col : null}
            onEdit={(column) => start(film, column)}
          />
        ))}
        {!rows.length && (
          <p className={styles.nothing}>
            Nothing on the shelf matches.{' '}
            <button type="button" onClick={() => dispatch({ type: 'view', view: { sort: null, filters: [], q: '' } })}>
              Reset view
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
