import type { Option } from '@/types/column';
import styles from '../Cells.module.css';

/** The film type, drawn as an 8px shape so every font shows the same size. */
export default function Glyph({ shape }: { shape: NonNullable<Option['glyph']> }) {
  return (
    <svg className={styles.glyph} viewBox="0 0 8 8" aria-hidden="true">
      {shape === 'square' ? (
        <rect width="8" height="8" />
      ) : shape === 'ring' ? (
        <circle cx="4" cy="4" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      ) : (
        <circle cx="4" cy="4" r="4" />
      )}
    </svg>
  );
}
