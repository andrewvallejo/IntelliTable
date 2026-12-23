import type { ViewProps } from '../types';
import styles from './AvatarCell.module.css';
import cells from '../Cells.module.css';

export default function AvatarCell({ text }: ViewProps) {
  return (
    <span className={styles.person}>
      <span className={styles.initials} aria-hidden="true">
        {text.split(' ').map((w) => w[0]).join('')}
      </span>
      <span className={cells.clip}>{text}</span>
    </span>
  );
}
