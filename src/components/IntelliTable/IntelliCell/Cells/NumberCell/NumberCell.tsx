import type { ViewProps } from '../types';
import styles from '../Cells.module.css';

export default function NumberCell({ text }: ViewProps) {
  return <span className={styles.mono}>{text || '—'}</span>;
}
