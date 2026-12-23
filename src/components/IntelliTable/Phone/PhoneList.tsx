import { useRef, type ReactNode } from 'react';
import DraftMark from '../PencilMark/DraftMark';
import { PencilDash } from '../PencilMark/PencilMark';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import { useTableApi } from '../context';
import { useFlip } from '@/hooks/useFlip';
import { columnByKey, columns } from '@/columns';
import { cellKey, savedText, seenText } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import { monthYear, plain } from '@/utils/view';
import type { Film } from '@/types/table';
import styles from './Phone.module.css';

/** The fields a row always shows. Any other change takes the date's place. */
const shown = ['stock', 'maker', 'type', 'iso', 'rolls'];

export default function PhoneList({ rows }: { rows: Film[] }) {
  const { state, comparing, openRow, dispatch } = useTableApi();
  const list = useRef<HTMLUListElement>(null);
  useFlip(list, ':scope > li[data-row]', rows.map((f) => f.id).join(), 'y', 240);

  return (
    <ul ref={list} className={styles.list}>
      {rows.map((film) => {
        const changed = columns.filter((c) => cellKey(film.id, c.key) in state.drafts).map((c) => c.key as string);
        // Where things sit follows the drafts; what they say follows Compare.
        const see = (col: string) => (comparing ? savedText(film, col) : seenText(film, col, state.drafts));
        const elsewhere = changed.filter((c) => !shown.includes(c) && c !== 'bestBefore');
        if (elsewhere.length && changed.includes('bestBefore')) elsewhere.push('bestBefore');
        const stand = elsewhere[0];

        const piece = (col: string, text: ReactNode) => {
          const problem = comparing ? null : draftState(state, film, col).problem;
          return (
            <span className={styles.piece}>
              {problem && <ErrorFlag message={problem} />}
              <span className={styles.value}>
                {text}
                <DraftMark id={cellKey(film.id, col)} present={changed.includes(col)}
                  column={columns.indexOf(columnByKey.get(col)!)} lifted={comparing} />
              </span>
            </span>
          );
        };
        const date = see('bestBefore');
        const words = (col: string) =>
          col === 'onRoll' && see(col) ? see(col) : plain(col, see(col), film);

        return (
          <li key={film.id} data-row={film.id}>
            <button type="button" className={styles.row} onClick={() => openRow(film.id)}>
              {changed.length > 0 && (
                <span className={styles.margin}>
                  <PencilDash row={film.id} lifted={comparing} />
                </span>
              )}
              <span className={styles.line}>
                <span className={styles.clip}>{piece('stock', <span className={styles.name}>{see('stock')}</span>)}</span>
                <span className={styles.rolls}>{piece('rolls', `×${see('rolls')}`)}</span>
              </span>
              <span className={`${styles.line} ${styles.facts}`}>
                <span className={styles.clip}>
                  {piece('maker', plain('maker', see('maker'), film))} ·{' '}
                  {piece('type', plain('type', see('type'), film))} · {piece('iso', `ISO ${see('iso')}`)}
                </span>
                <span className={styles.end}>
                  {stand ? (
                    <>
                      <span className={styles.clip}>
                        {piece(stand, `${columnByKey.get(stand)!.header} ${words(stand)}`)}
                      </span>
                      {elsewhere.length > 1 && <span className={styles.plus}>+{elsewhere.length - 1}</span>}
                    </>
                  ) : (
                    piece('bestBefore', Number.isNaN(Date.parse(date)) ? date || 'No date' : monthYear(date))
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
      {!rows.length && (
        <li className={styles.nothing}>
          Nothing on the shelf matches.{' '}
          <button type="button" onClick={() => dispatch({ type: 'view', view: { sort: null, filters: [], q: '' } })}>
            Reset view
          </button>
        </li>
      )}
    </ul>
  );
}
