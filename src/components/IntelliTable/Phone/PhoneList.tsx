import PencilMark, { PencilDash } from '../PencilMark/PencilMark';
import { useTableApi } from '../context';
import { columnByKey } from '@/columns';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import { seenText, splitKey } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import { labelOf, monthYear } from '@/utils/view';
import type { Film } from '@/types/table';
import styles from './Phone.module.css';

export default function PhoneList({ rows }: { rows: Film[] }) {
  const { state, comparing, openRow, dispatch } = useTableApi();
  const drafts = comparing ? {} : state.drafts;

  return (
    <ul className={styles.list}>
      {rows.map((film) => {
        const see = (col: string) => seenText(film, col, drafts);
        const drafted = Object.keys(drafts).some((k) => k.startsWith(`${film.id}:`));
        const date = see('bestBefore');
        const problem = Object.keys(drafts)
          .filter((k) => splitKey(k).row === film.id)
          .map((k) => draftState(state, film, splitKey(k).col).problem)
          .find(Boolean);
        return (
          <li key={film.id} data-row={film.id}>
            <button type="button" className={styles.row} onClick={() => openRow(film.id)}>
              {drafted && (
                <span className={styles.margin}>
                  <PencilDash row={film.id} />
                </span>
              )}
              <span className={styles.line}>
                <span className={styles.nameBox}>
                  <span className={styles.name}>{see('stock')}</span>
                  {drafted && <PencilMark row={film.id} column={0} />}
                </span>
                <span className={styles.rolls}>
                  {problem && <ErrorFlag message={problem} />}×{see('rolls')}
                </span>
              </span>
              <span className={`${styles.line} ${styles.facts}`}>
                <span className={styles.name}>
                  {see('maker')} · {labelOf(columnByKey.get('type')!, see('type'))} · ISO {see('iso')}
                </span>
                <span>{Number.isNaN(Date.parse(date)) ? date || 'No date' : monthYear(date)}</span>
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
