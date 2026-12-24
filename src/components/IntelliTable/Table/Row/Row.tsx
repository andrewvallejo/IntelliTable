import { useState } from 'react';
import IntelliCell, { ErrorFlag } from '../../IntelliCell/IntelliCell';
import CellMessage from './CellMessage';
import { DraftDash } from '../../PencilMark/DraftMark';
import { cells } from '../../IntelliCell/Cells';
import { useTableApi } from '../../context';
import { cellKey, seenText } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import type { ColumnMeta } from '@/types/column';
import type { Film } from '@/types/table';
import styles from './Row.module.css';

interface Props {
  film: Film;
  columns: ColumnMeta[];
  width: number;
  /** The one cell of the grid that Tab reaches. */
  tabCol: string | null;
  selectedCol: string | null;
  editingCol: string | null;
  onEdit: (column: ColumnMeta) => void;
}

export default function Row({ film, columns, width, tabCol, selectedCol, editingCol, onEdit }: Props) {
  const { state, comparing, select, openRow, notice } = useTableApi();
  const drafted = Object.keys(state.drafts).some((k) => k.startsWith(`${film.id}:`));

  return (
    <div className={`${styles.row} ${state.view.row === film.id ? styles.open : ''}`} role="row"
      data-row={film.id} style={{ minWidth: width }}>
      <span className={styles.gutter} role="rowheader">
        <button type="button" tabIndex={-1} className={styles.frame} aria-label={`Open ${film.stock}`}
          onClick={() => openRow(film.id)}>
          {film.id}
        </button>
        <DraftDash row={film.id} present={drafted} lifted={comparing} />
      </span>
      {columns.map((column, i) => (
        <Cell
          key={column.key}
          film={film}
          column={column}
          last={i === columns.length - 1}
          tabbable={tabCol === column.key}
          selected={selectedCol === column.key}
          editing={editingCol === column.key}
          notice={notice?.key === cellKey(film.id, column.key) ? notice.text : null}
          problem={comparing ? null : draftState(state, film, column.key).problem}
          draft={cellKey(film.id, column.key) in state.drafts}
          title={column.type === 'text' ? seenText(film, column.key, state.drafts) : undefined}
          onSelect={() => select({ row: film.id, col: column.key })}
          onEdit={() => onEdit(column)}
        />
      ))}
    </div>
  );
}

interface CellProps {
  film: Film;
  column: ColumnMeta;
  last: boolean;
  tabbable: boolean;
  selected: boolean;
  editing: boolean;
  notice: string | null;
  problem: string | null;
  draft: boolean;
  title?: string;
  onSelect: () => void;
  onEdit: () => void;
}

function Cell({ film, column, last, tabbable, selected, editing, notice, problem, draft, title, onSelect, onEdit }: CellProps) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const message = editing ? null : (notice ?? (selected ? problem : null));

  return (
    <div
      ref={setNode}
      role="gridcell"
      className={[
        styles.cell,
        styles[`tier${column.tier}`],
        cells[column.type].align === 'right' ? styles.right : '',
        column.key === 'stock' ? styles.stock : '',
        selected ? styles.selected : '',
        editing ? styles.editing : '',
        column.readOnly ? styles.readOnly : '',
        problem && !editing ? styles.flagged : '',
      ].join(' ')}
      style={{ width: column.width, flexGrow: last ? 1 : 0 }}
      tabIndex={tabbable ? 0 : -1}
      title={title}
      aria-selected={selected}
      aria-readonly={column.readOnly ? true : undefined}
      data-cell={cellKey(film.id, column.key)}
      data-draft={draft || undefined}
      data-invalid={problem ? true : undefined}
      data-editing={editing || undefined}
      onFocus={() => !selected && onSelect()}
      onClick={() => {
        onSelect();
        if (!editing) node?.focus({ preventScroll: true });
      }}
      onDoubleClick={onEdit}
    >
      <IntelliCell film={film} column={column} surface="grid" anchor={node} />
      {problem && !editing && (
        <span className={styles.flag}>
          <ErrorFlag message={problem} />
        </span>
      )}
      {message && <CellMessage text={message} anchor={node} />}
    </div>
  );
}
