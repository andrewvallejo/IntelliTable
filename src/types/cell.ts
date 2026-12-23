export type CellType =
  | 'text'
  | 'number'
  | 'currency'
  | 'boolean'
  | 'date'
  | 'link'
  | 'tags'
  | 'rating'
  | 'progress'
  | 'select'
  | 'avatar';

/** A typed value as it is stored in a saved row. */
export type TableCell = string | number | boolean | string[] | null;
