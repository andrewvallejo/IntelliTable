import { cells } from './Cells';
import DraftMark from '../PencilMark/DraftMark';
import { useTableApi, type Surface } from '../context';
import { columns } from '@/columns';
import { cellKey, savedText } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import type { ColumnMeta } from '@/types/column';
import type { Film } from '@/types/table';
import styles from './IntelliCell.module.css';

interface Props {
  film: Film;
  column: ColumnMeta;
  surface: Surface;
  anchor: Element | null;
}

/** One value wherever it shows: the saved print, the pencil over it, or its editor. */
export default function IntelliCell({ film, column, surface, anchor }: Props) {
  const { state, comparing, editing, setEditing, commit, select, moveFrom, phone } = useTableApi();
  const entry = cells[column.type];
  const { draft } = draftState(state, film, column.key);
  const showDraft = draft !== undefined && !comparing;
  const text = showDraft ? draft : savedText(film, column.key);
  const valid = !(showDraft && entry.validate(draft, column, film));

  const isEditing = editing?.row === film.id && editing.col === column.key && editing.surface === surface;

  if (isEditing && entry.Editor) {
    const current = state.drafts[cellKey(film.id, column.key)] ?? savedText(film, column.key);
    return (
      <entry.Editor
        key={cellKey(film.id, column.key)}
        column={column}
        film={film}
        surface={surface}
        initial={current}
        typed={editing.typed}
        label={`${column.header} for ${film.stock}`}
        anchor={phone ? null : anchor}
        onCommit={(input, move) => {
          if (input !== null) commit(film.id, column.key, input);
          setEditing(null);
          if (move && surface === 'grid') moveFrom(film.id, column.key, move);
        }}
        onCancel={() => {
          setEditing(null);
          if (surface === 'grid') select({ row: film.id, col: column.key }, true);
        }}
      />
    );
  }

  const inPlace = !column.readOnly && !comparing && (column.type === 'boolean' || column.type === 'rating');
  return (
    <span
      className={[
        styles.value,
        column.type === 'progress' ? styles.clearBar : '',
        draft === undefined ? '' : styles.drafted,
      ].join(' ')}
    >
      <span className={styles.content}>
        <entry.View
          text={text}
          valid={valid}
          column={column}
          film={film}
          surface={surface}
          onSet={inPlace ? (value) => commit(film.id, column.key, value) : undefined}
        />
      </span>
      <DraftMark
        id={cellKey(film.id, column.key)}
        present={draft !== undefined}
        column={columns.indexOf(column)}
        lifted={comparing}
      />
    </span>
  );
}

export function ErrorFlag({ message }: { message: string }) {
  return (
    <span className={styles.flag} data-flag role="img" aria-label={message} title={message}>
      !
    </span>
  );
}
