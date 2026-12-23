import type { ViewProps } from '../types';
import styles from './RatingCell.module.css';

export default function RatingCell({ text, valid, column, film, onSet }: ViewProps) {
  if (!valid) return <span>{text || '—'}</span>;
  const n = Number(text);
  return (
    <span className={styles.dots} role={onSet ? 'group' : 'img'}
      aria-label={`${column.header} for ${film.stock}: ${n} of 5`}>
      {[1, 2, 3, 4, 5].map((i) =>
        onSet ? (
          <button key={i} type="button" tabIndex={-1} className={styles.hit} aria-label={`${i} of 5`}
            aria-pressed={i === n} onClick={() => onSet(String(i === n ? 0 : i))}>
            <span className={i <= n ? styles.full : styles.dot} />
          </button>
        ) : (
          <span key={i} className={styles.hit}>
            <span className={i <= n ? styles.full : styles.dot} />
          </span>
        ),
      )}
    </span>
  );
}
