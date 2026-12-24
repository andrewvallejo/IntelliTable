import type { CellType } from './cell';
import type { Film } from './table';

export type ColumnKey = Exclude<keyof Film, 'id' | 'rollTotal'>;

export interface Option {
  id: string;
  label: string;
  glyph?: 'dot' | 'square' | 'ring';
}

export interface ColumnMeta {
  key: ColumnKey;
  type: CellType;
  header: string;
  width: number;
  /** 1 is the name, 2 the facts you scan, 3 the rest. */
  tier: 1 | 2 | 3;
  readOnly?: string;
  hidden?: boolean;
  options?: readonly Option[];
  /** Words for ascending and descending, as the view sentence says them. */
  order: readonly [string, string];
}
