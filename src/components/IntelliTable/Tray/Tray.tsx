import { useEffect, useState, type PointerEvent } from 'react';
import PencilMark from '../PencilMark/PencilMark';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import { useTableApi } from '../context';
import { useTrayMorph } from '@/hooks/useTrayMorph';
import { columnByKey } from '@/columns';
import { plain } from '@/utils/view';
import { savedText, splitKey } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import styles from './Tray.module.css';

const many = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export default function Tray({ shownRows, onSave, onHold }: {
  shownRows: ReadonlySet<string>;
  onSave: () => void;
  onHold: (held: boolean | 'toggle') => void;
}) {
  const { state, dispatch, comparing, phone } = useTableApi();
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
  const sending = saving
    ? Object.entries(saving).filter(([key, draft]) => drafts[key] === draft && !changes.find((c) => c.key === key)?.problem).length
    : 0;

  useEffect(() => {
    if (!discarded) return;
    const timer = setTimeout(() => dispatch({ type: 'forget' }), 8000);
    return () => clearTimeout(timer);
  }, [discarded, dispatch]);

  const phase = saving ? 'saving' : !count ? 'empty' : confirm ? 'confirm' : review ? 'review' : 'drafts';
  const noun = many(count, 'draft');
  const whole =
    note ||
    (!count
      ? 'No unsaved changes'
      : `${origin === 'examples' ? many(count, 'example draft') : origin === 'link' ? `${noun} came with this link` : noun}${broken ? ` · ${broken} ${broken === 1 ? 'needs' : 'need'} fixing` : ''}${hidden ? ` (${hidden} hidden by the filter)` : ''}`);
  // The phone has one short line. Review spells the rest out.
  const short =
    note.replace(/\.? (\d+) still needs? fixing\./, ' · $1 to fix') ||
    (!count ? 'No unsaved changes' : origin === 'examples' ? many(count, 'example') : noun);
  const summary = phone ? short : whole;

  const { tray, inner, label } = useTrayMorph(phase, summary);

  const hold = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    onHold(true);
  };
  const askToDiscard = () => {
    setReview(false);
    setConfirm(true);
  };

  return (
    <div ref={tray} className={styles.tray} data-tray data-state={phase}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (review || confirm)) {
          e.stopPropagation();
          setReview(false);
          setConfirm(false);
        }
      }}>
      <div ref={inner} className={styles.inner}>
        {phase === 'review' && (
          <div className={styles.sheet}>
            {phone && (
              <div className={styles.about}>
                <span>{whole}</span>
                <button type="button" className={styles.button} onClick={askToDiscard}>Discard</button>
              </div>
            )}
            <ul className={styles.list} aria-label="Unsaved changes">
              {[...changes].sort((a, b) => Number(!a.problem) - Number(!b.problem) || a.key.localeCompare(b.key)).map((c) => (
                <li key={c.key} className={styles.change} data-change={c.key}>
                  <span className={styles.what}>
                    <span className={styles.name} title={c.film.stock}>{c.film.stock}</span>
                    <span>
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
          </div>
        )}
        <div className={styles.bar}>
          {phase === 'confirm' ? (
            <>
              <span className={styles.count}>Discard {noun}?</span>
              <button type="button" className={styles.primary} autoFocus
                onClick={() => {
                  setConfirm(false);
                  dispatch({ type: 'discard' });
                }}>
                Discard
              </button>
              <button type="button" className={styles.button} onClick={() => setConfirm(false)}>Keep</button>
            </>
          ) : (
            <>
              {count > 0 && <PencilMark row="01" column={0} onStrip lifted={comparing} />}
              <span className={styles.count}>
                {/* Both lines hold their place, so nothing moves while comparing. */}
                <span ref={label} className={comparing ? styles.away : ''}>
                  {summary}
                  {phone && broken > 0 && (
                    <span className={styles.toFix}>
                      {' · '}
                      <ErrorFlag message={`${broken} ${broken === 1 ? 'needs' : 'need'} fixing`} /> {broken}
                    </span>
                  )}
                </span>
                {comparing && <span className={styles.showing}>Showing saved</span>}
              </span>
              {count > 0 && (
                <span className={styles.actions}>
                  <button type="button" className={styles.button} aria-pressed={comparing}
                    onPointerDown={hold}
                    onPointerUp={() => onHold(false)}
                    onPointerCancel={() => onHold(false)}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => e.detail === 0 && onHold('toggle')}>
                    Compare
                  </button>
                  <button type="button" className={`${styles.button} ${styles.review}`} aria-expanded={review}
                    onClick={() => setReview(!review)}>
                    {review ? 'Close' : 'Review'}
                  </button>
                  {!phone && <button type="button" className={styles.button} onClick={askToDiscard}>Discard</button>}
                  <button type="button" className={`${styles.primary} ${styles.save}`} disabled={!!saving || !ready} onClick={onSave}>
                    {saving ? `Saving ${sending}…` : `Save ${ready}`}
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
    </div>
  );
}
