import { useState, type PointerEvent } from 'react';
import PencilMark from '../PencilMark/PencilMark';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import ReviewList from './ReviewList';
import { useTableApi } from '../context';
import { useTrayMorph } from '@/hooks/useTrayMorph';
import { useLeave } from '@/hooks/useLeave';
import { reducedMotion } from '@/utils/motion';
import { splitKey } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import styles from './Tray.module.css';

const many = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

interface Props {
  shownRows: ReadonlySet<string>;
  onSave: () => void;
  onHold: (held: boolean | 'toggle') => void;
}

export default function TrayBox({ shownRows, onSave, onHold }: Props) {
  const { state, dispatch, comparing, phone, goTo } = useTableApi();
  const [review, setReview] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { drafts, films, view, order, origin, saving, note, discarded } = state;

  const changes = Object.entries(drafts).map(([key, draft]) => {
    const { row, col } = splitKey(key);
    const film = films.find((f) => f.id === row)!;
    return { key, row, col, film, draft, problem: draftState(state, film, col).problem };
  });
  const count = changes.length;
  const broken = changes.filter((c) => c.problem);
  const hiddenRows = changes.filter((c) => !shownRows.has(c.row)).length;
  const inHiddenColumns = phone ? [] : changes.filter((c) => shownRows.has(c.row) && !view.cols.includes(c.col));
  const ready = count - broken.length;
  const sending = saving
    ? Object.entries(saving).filter(([key, draft]) => drafts[key] === draft && !broken.some((c) => c.key === key)).length
    : 0;

  const phase = saving ? 'saving' : !count ? 'empty' : confirm ? 'confirm' : review ? 'review' : 'drafts';
  const group = phase === 'confirm' || phase === 'empty' ? phase : 'drafts';
  const { tray, inner, bar, sheet, label } = useTrayMorph(review && count > 0 && !confirm, `${group} ${note}`);

  // Rises into place when the first draft is made, and drops away when done.
  useLeave(
    tray,
    () => (reducedMotion() ? [{ opacity: 0 }, { opacity: 0 }] : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }]),
    200,
  );

  const toFirst = () => {
    const place = (c: { row: string; col: string }) =>
      (order.indexOf(c.row) + 1 || order.length + 1) * 100 + view.cols.indexOf(c.col);
    const [first] = [...broken].sort((a, b) => place(a) - place(b));
    if (first) goTo(first.row, first.col);
  };
  const toFix = (words: string) => (
    <button type="button" className={styles.link} onClick={toFirst}>
      {phone && <ErrorFlag message="Needs fixing" />} {words}
    </button>
  );
  const needs = `${broken.length} ${broken.length === 1 ? 'needs' : 'need'} fixing`;
  const noun = many(count, 'draft');

  const summary = () => {
    if (note) {
      return (
        <>
          {note}
          {broken.length > 0 && <> {toFix(phone ? `${broken.length} to fix` : `${broken.length} still ${broken.length === 1 ? 'needs' : 'need'} fixing`)}</>}
        </>
      );
    }
    // Nothing can be saved, so the only thing to say is what to do.
    if (!ready) return toFix(needs);
    // The phone has one short line. Review spells the rest out.
    const lead =
      origin === 'examples'
        ? many(count, phone ? 'example' : 'example draft')
        : origin === 'link' && !phone ? `${noun} came with this link` : noun;
    return (
      <>
        {lead}
        {broken.length > 0 && (phone ? toFix(`${broken.length} to fix`) : <> · {toFix(needs)}</>)}
        {!phone && hiddenRows > 0 && <span className={styles.quiet}> ({hiddenRows} hidden by the filter)</span>}
        {inHiddenColumns.length > 0 && (
          <>
            {' '}
            <button type="button" className={styles.link}
              onClick={() =>
                dispatch({ type: 'view', view: { cols: [...new Set([...view.cols, ...inHiddenColumns.map((c) => c.col)])] } })
              }>
              ({inHiddenColumns.length} in a hidden column)
            </button>
          </>
        )}
      </>
    );
  };
  const whole = `${noun}${origin === 'link' ? ' came with this link' : ''}${broken.length ? ` · ${needs}` : ''}${hiddenRows ? ` (${hiddenRows} hidden by the filter)` : ''}`;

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
      <div ref={inner} className={`${styles.inner} ${phase === 'review' ? styles.wide : ''}`}>
        {count > 0 && (
          <ReviewList
            ref={sheet}
            open={review && !confirm}
            changes={changes}
            about={phone ? whole : null}
            onDiscard={askToDiscard}
          />
        )}
        <div ref={bar} className={styles.bar}>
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
              {count > 0 && <PencilMark row="01" column={0} onStrip lifted={comparing} />}
              <span className={styles.count}>
                {/* Both lines hold their place, so nothing moves while comparing. */}
                <span ref={label} className={comparing ? styles.away : ''}>{summary()}</span>
                {comparing && <span>Showing saved</span>}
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
                  {(ready > 0 || saving) && (
                    <button type="button" className={`${styles.primary} ${styles.save}`} disabled={!!saving} onClick={onSave}>
                      {saving ? (phone ? 'Saving…' : `Saving ${sending}…`) : `Save ${ready}`}
                    </button>
                  )}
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
