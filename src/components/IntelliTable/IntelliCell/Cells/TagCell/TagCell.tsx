import { splitTags } from '@/utils/codecs';
import type { ViewProps } from '../types';
import styles from './TagCell.module.css';
import cells from '../Cells.module.css';

export default function TagCell({ text }: ViewProps) {
  const tags = splitTags(text);
  if (!tags.length) return <span className={cells.faint}>—</span>;
  return (
    <span className={styles.tags} title={tags.join(', ')}>
      {tags.slice(0, 2).map((tag) => (
        <span key={tag} className={styles.tag}>{tag}</span>
      ))}
      {tags.length > 2 && <span className={styles.more}>+{tags.length - 2}</span>}
    </span>
  );
}
