import type { ViewProps } from '../types';
import styles from './CheckmarkCell.module.css';

export default function CheckmarkCell({ text, column, film, onSet }: ViewProps) {
  const on = text === '1';
  const box = (
    <span className={on ? styles.on : styles.off}>
      {on && (
        <svg viewBox="0 0 14 14" aria-hidden="true">
          <path d="M3 7.5 L6 10 L11 4" />
        </svg>
      )}
    </span>
  );
  const label = `${column.header} for ${film.stock}: ${on ? 'yes' : 'no'}`;
  return onSet ? (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} tabIndex={-1}
      className={styles.button} onClick={() => onSet(on ? '0' : '1')}>
      {box}
    </button>
  ) : (
    <span className={styles.button} role="img" aria-label={label}>{box}</span>
  );
}
