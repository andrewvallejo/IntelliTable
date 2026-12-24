import { useEffect, useRef, useState } from 'react';
import IntelliCell, { ErrorFlag } from '../IntelliCell/IntelliCell';
import { cells } from '../IntelliCell/Cells';
import OutArrow from '../IntelliCell/Cells/LinkCell/OutArrow';
import { useTableApi } from '../context';
import { cellKey, savedText, seenText } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import { plain, siteName } from '@/utils/view';
import type { ColumnMeta } from '@/types/column';
import type { Film } from '@/types/table';
import styles from './Field.module.css';

/** A column's value as a labeled line, in the inspector and on the phone record. */
export default function Field({ film, column, heading }: {
  film: Film;
  column: ColumnMeta;
  /** The name at the top of an open row: the same field, set large, no label. */
  heading?: boolean;
}) {
  const { state, comparing, editing, setEditing, commit, notice, say, phone } = useTableApi();
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const line = useRef<HTMLDivElement>(null);
  const { key, draft, problem } = draftState(state, film, column.key);
  const active = editing?.surface === 'field' && editing.row === film.id && editing.col === column.key;
  const inPlace = column.type === 'boolean' || column.type === 'rating';
  const shownProblem = comparing || active ? null : problem;
  const address =
    column.type !== 'link' || active || shownProblem ? ''
    : comparing ? savedText(film, column.key)
    : seenText(film, column.key, state.drafts);

  useEffect(() => {
    if (!active || !phone) return;
    // After the keyboard has taken its half of the screen.
    const timer = setTimeout(() => line.current?.scrollIntoView({ block: 'center' }), 250);
    return () => clearTimeout(timer);
  }, [active, phone]);

  const start = () => {
    if (column.readOnly) return say(column.readOnly, cellKey(film.id, column.key));
    if (cells[column.type].Editor) setEditing({ row: film.id, col: column.key, surface: 'field' });
  };

  return (
    <div ref={line} className={`${styles.field} ${heading ? styles.heading : ''}`} data-field={column.key}
      data-draft={draft !== undefined || undefined} data-invalid={shownProblem ? true : undefined}>
      {!heading && <span className={styles.label}>{column.header}</span>}
      <div
        ref={setNode}
        className={`${styles.value} ${column.readOnly ? styles.readOnly : ''} ${column.type === 'text' ? styles.wrap : ''}`}
        role={inPlace || active ? undefined : 'button'}
        tabIndex={active ? -1 : 0}
        aria-label={inPlace || active ? undefined : `${column.header}: ${plain(column.key, seenText(film, column.key, state.drafts), film)}`}
        onClick={() => !active && !inPlace && start()}
        onKeyDown={(e) => {
          if (active) return;
          const now = seenText(film, column.key, state.drafts);
          if (column.type === 'rating') {
            const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
            if (by) commit(film.id, column.key, String(Math.max(0, Math.min(5, (Number(now) || 0) + by))));
            else if (/^[0-5]$/.test(e.key)) commit(film.id, column.key, e.key);
            else return;
            e.preventDefault();
          } else if (column.type === 'boolean' && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault();
            commit(film.id, column.key, now === '1' ? '0' : '1');
          } else if ((e.key === 'Enter' || e.key === 'F2') && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            start();
          }
        }}
      >
        <IntelliCell film={film} column={column} surface="field" anchor={node} />
        {shownProblem && <ErrorFlag message={shownProblem} />}
      </div>
      {address && (
        <a className={styles.visit} href={address} target="_blank" rel="noreferrer"
          aria-label={`Open ${siteName(address)}`}>
          <OutArrow size={11} />
        </a>
      )}
      {(shownProblem || notice?.key === key) && !active && (
        <p className={styles.message}>{notice?.key === key ? notice.text : shownProblem}</p>
      )}
    </div>
  );
}
