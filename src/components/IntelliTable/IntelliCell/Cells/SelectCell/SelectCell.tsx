import { labelOf } from '@/utils/view';
import type { ViewProps } from '../types';
import styles from '../Cells.module.css';

export default function SelectCell({ text, column }: ViewProps) {
  const glyph = column.options?.find((o) => o.id === text)?.glyph;
  return (
    <span className={styles.clip}>
      {glyph && <span className={styles.glyph} aria-hidden="true">{glyph}</span>}
      {labelOf(column, text) || '—'}
    </span>
  );
}
