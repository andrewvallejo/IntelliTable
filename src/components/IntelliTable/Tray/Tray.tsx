import { useEffect, useState } from 'react';
import PencilMark from '../PencilMark/PencilMark';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import { useTableApi } from '../context';
import { columnByKey } from '@/columns';
import { labelOf, monthYear } from '@/utils/view';
import { savedText, splitKey } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import type { Film } from '@/types/table';
import styles from './Tray.module.css';

/** A draft or saved value as the review list writes it. */
function plain(col: string, text: string, film: Film) {
  const column = columnByKey.get(col)!;
  if (text === '') return column.type === 'date' ? 'no date' : '—';
  switch (column.type) {
    case 'boolean':
      return text === '1' ? 'yes' : 'no';
    case 'tags':
      return text.split('~').join(', ');
    case 'date':
      return Number.isNaN(Date.parse(text)) ? text : monthYear(text);
    case 'currency':
      return Number.isNaN(Number(text)) ? text : `$${text}`;
    case 'progress':
      return `${text} of ${film.rollTotal}`;
    default:
      return labelOf(column, text);
  }
}

export default function Tray({ shownRows, onSave, onHold }: {
  shownRows: ReadonlySet<string>;
  onSave: () => void;
  onHold: (held: boolean | 'toggle') => void;
}) {
  const { state, dispatch, comparing } = useTableApi();
  const [review, setReview] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { drafts, films, origin, saving, note, discarded } = state;

  const changes = Object.entries(drafts).map(([key, draft]) => {
    const { row, col } = splitKey(key);
    const film = films.find((f) => f.id === row)!;
    return { key, row, col, film, draft, problem: draftState(state, film, col).problem };
  });
  const count = changes.length;
  const broken = changes.filter((c) => c.problem).length;
  const hidden = changes.filter((c) => !shownRows.has(c.row)).length;
  const ready = count - broken;

  useEffect(() => {
    if (!discarded) return;
    const timer = setTimeout(() => dispatch({ type: 'forget' }), 8000);
    return () => clearTimeout(timer);
  }, [discarded, dispatch]);

  const phase = saving ? 'saving' : !count ? 'empty' : confirm ? 'confirm' : review ? 'review' : 'drafts';
  const noun = `${count} ${count === 1 ? 'draft' : 'drafts'}`;
  const summary = comparing
    ? 'Showing saved'
    : note ||
      (!count
        ? 'No unsaved changes'
        : `${origin === 'examples' ? `${count} example ${count === 1 ? 'draft' : 'drafts'}` : origin === 'link' ? `${noun} came with this link` : noun}${broken ? ` · ${broken} ${broken === 1 ? 'needs' : 'need'} fixing` : ''}`);

  return (
    <div className={styles.tray} data-tray data-state={phase}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (review || confirm)) {
          e.stopPropagation();
          setReview(false);
          setConfirm(false);
        }
      }}>
      {phase === 'review' && (
        <ul className={styles.list} aria-label="Unsaved changes">
          {[...changes].sort((a, b) => Number(!a.problem) - Number(!b.problem) || a.key.localeCompare(b.key)).map((c) => (
            <li key={c.key} className={styles.change} data-change={c.key}>
              <span className={styles.what}>
                <span className={styles.name} title={c.film.stock}>{c.film.stock}</span>
                <span className={styles.diff}>
                  {columnByKey.get(c.col)!.header}{' '}
                  <span className={styles.old}>{plain(c.col, savedText(c.film, c.col), c.film)}</span>
                  {' → '}
                  {plain(c.col, c.draft, c.film)}
                </span>
                {c.problem && (
                  <span className={styles.problem}>
                    <ErrorFlag message={c.problem} />
                    {c.problem}
                  </span>
                )}
              </span>
              <button type="button" className={styles.button} onClick={() => dispatch({ type: 'revert', key: c.key })}>
                Revert
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={`${styles.bar} ${summary.length + (hidden ? 30 : 0) > 18 && count > 0 ? styles.long : ''}`}>
        {phase === 'confirm' ? (
          <>
            <span className={styles.count}>Discard {noun}?</span>
            <button type="button" className={styles.primary} autoFocus
              onClick={() => {
                setConfirm(false);
                setReview(false);
                dispatch({ type: 'discard' });
              }}>
              Discard
            </button>
            <button type="button" className={styles.button} onClick={() => setConfirm(false)}>Keep</button>
          </>
        ) : (
          <>
            {count > 0 && !comparing && <PencilMark row="01" column={0} onStrip />}
            <span className={styles.count}>
              {summary}
              {hidden > 0 && !comparing && <span className={styles.hidden}> ({hidden} hidden by the filter)</span>}
            </span>
            {count > 0 && (
              <span className={styles.actions}>
                <button type="button" className={styles.button} aria-pressed={comparing}
                  onPointerDown={() => onHold(true)}
                  onPointerUp={() => onHold(false)}
                  onPointerLeave={() => onHold(false)}
                  onPointerCancel={() => onHold(false)}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={(e) => e.detail === 0 && onHold('toggle')}>
                  Compare
                </button>
                <button type="button" className={styles.button} aria-expanded={review} onClick={() => setReview(!review)}>
                  Review
                </button>
                <button type="button" className={styles.button} onClick={() => setConfirm(true)}>Discard</button>
                <button type="button" className={styles.primary} disabled={saving || !ready} onClick={onSave}>
                  {saving ? `Saving ${ready}…` : `Save ${ready}`}
                </button>
              </span>
            )}
            {discarded && (
              <button type="button" className={styles.button} onClick={() => dispatch({ type: 'restore' })}>Undo</button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
