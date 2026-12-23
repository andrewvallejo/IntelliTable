import type { ViewProps } from '../types';
import styles from '../Cells.module.css';

export default function CurrencyCell({ text, valid }: ViewProps) {
  return (
    <span className={styles.mono}>
      {valid && <span className={styles.faint}>$</span>}
      {text || '—'}
    </span>
  );
}
