import type { ViewProps } from '../types';
import styles from './LinkCell.module.css';
import cells from '../Cells.module.css';

export default function LinkCell({ text, valid }: ViewProps) {
  if (!text) return <span className={cells.faint}>—</span>;
  if (!valid) return <span className={cells.clip}>{text}</span>;
  return (
    <a className={styles.link} href={text} target="_blank" rel="noreferrer" tabIndex={-1} title={text}>
      <span className={cells.clip}>{new URL(text).hostname.replace(/^www\./, '')}</span>
      <span className={styles.arrow} aria-hidden="true">↗</span>
    </a>
  );
}
