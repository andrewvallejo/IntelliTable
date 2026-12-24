import { monthYear } from '@/utils/view';
import type { ViewProps } from '../types';
import styles from '../Cells.module.css';

function monthsAway(date: string) {
  const then = new Date(date);
  const now = new Date();
  return (then.getUTCFullYear() - now.getFullYear()) * 12 + then.getUTCMonth() - now.getMonth();
}

export default function DateCell({ text, valid }: ViewProps) {
  if (!valid) return <span className={styles.clip}>{text || 'No date'}</span>;
  const away = monthsAway(text);
  if (away < 0) return <span className={styles.clip}>Expired {monthYear(text)}</span>;
  return (
    <span className={styles.clip}>
      {monthYear(text)}
      {away < 6 && <span className={styles.muted}> {away === 0 ? 'this month' : `in ${away} mo`}</span>}
    </span>
  );
}
