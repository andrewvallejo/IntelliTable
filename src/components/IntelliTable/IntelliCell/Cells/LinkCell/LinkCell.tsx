import { siteName } from '@/utils/view';
import OutArrow from './OutArrow';
import type { ViewProps } from '../types';
import styles from './LinkCell.module.css';
import cells from '../Cells.module.css';

export default function LinkCell({ text, valid, surface }: ViewProps) {
  if (!text) return <span className={cells.faint}>—</span>;
  if (!valid) return <span className={cells.clip}>{text}</span>;
  // In an open row the address is what you edit, and the link sits beside it.
  if (surface === 'field') return <span className={cells.clip}>{siteName(text)}</span>;
  return (
    <a className={styles.link} href={text} target="_blank" rel="noreferrer" tabIndex={-1} title={text}>
      <span className={cells.clip}>{siteName(text)}</span>
      <OutArrow size={8} />
    </a>
  );
}
