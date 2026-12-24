import { labelOf } from '@/utils/view';
import type { ViewProps } from '../types';
import styles from '../Cells.module.css';
import Glyph from './Glyph';

export default function SelectCell({ text, column }: ViewProps) {
  const glyph = column.options?.find((o) => o.id === text)?.glyph;
  return (
    <span className={styles.clip}>
      {glyph && <Glyph shape={glyph} />}
      {labelOf(column, text) || '—'}
    </span>
  );
}
