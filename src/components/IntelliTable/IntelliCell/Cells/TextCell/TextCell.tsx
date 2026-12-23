import type { ViewProps } from '../types';
import styles from '../Cells.module.css';

export default function TextCell({ text }: ViewProps) {
  return (
    <span className={styles.clip} title={text}>
      {text || <span className={styles.faint}>Empty</span>}
    </span>
  );
}
