import type { ViewProps } from '../types';
import styles from './ProgressCell.module.css';
import cells from '../Cells.module.css';

export default function ProgressCell({ text, valid, film }: ViewProps) {
  if (text === '') return <span className={cells.faint}>—</span>;
  if (!valid) return <span className={cells.mono}>{text}</span>;
  return (
    <span className={styles.progress}>
      <span>{text} of {film.rollTotal}</span>
      <span className={styles.track}>
        <span className={styles.bar} style={{ width: `${(Number(text) / film.rollTotal) * 100}%` }} />
      </span>
    </span>
  );
}
