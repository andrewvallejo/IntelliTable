import type { Ref } from 'react';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import { useTableApi } from '../context';
import { columnByKey } from '@/columns';
import { plain } from '@/utils/view';
import { savedText } from '@/utils/drafts';
import type { Film } from '@/types/table';
import styles from './Tray.module.css';

interface Change {
  key: string;
  col: string;
  film: Film;
  draft: string;
  problem: string | null;
}

interface Props {
  ref: Ref<HTMLDivElement>;
  open: boolean;
  changes: Change[];
  /** On the phone, the full sentence the bar has no room for. */
  about: string | null;
  onDiscard: () => void;
}

/** One line per change, old to new. Always there; the tray grows to show it. */
export default function ReviewList({ ref, open, changes, about, onDiscard }: Props) {
  const { dispatch } = useTableApi();
  const sorted = [...changes].sort((a, b) => Number(!a.problem) - Number(!b.problem) || a.key.localeCompare(b.key));

  return (
    <div ref={ref} className={`${styles.sheet} ${open ? styles.open : ''}`}>
      {about !== null && (
        <div className={styles.about}>
          <span>{about}</span>
          <button type="button" className={styles.button} onClick={onDiscard}>Discard</button>
        </div>
      )}
      <ul className={styles.list} aria-label="Unsaved changes">
        {sorted.map((c) => (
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
  );
}
