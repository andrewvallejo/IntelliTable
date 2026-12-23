export interface Film {
  id: string;
  stock: string;
  maker: string;
  type: string;
  iso: number;
  rolls: number;
  paid: number;
  bestBefore: string;
  onRoll: number | null;
  rollTotal: number;
  rating: number;
  goodFor: string[];
  keeper: string;
  cold: boolean;
  site: string;
}

/**
 * Unsaved edits, keyed `row:column`. A draft is text: the canonical form of a
 * value, or exactly what was typed when it can't be read as one.
 */
export type Drafts = Readonly<Record<string, string>>;

export type SortDirection = 'asc' | 'desc';

export interface Sort {
  key: string;
  dir: SortDirection;
}

export type Filter =
  | { key: string; kind: 'contains'; text: string }
  | { key: string; kind: 'any'; values: string[] }
  | { key: string; kind: 'range'; from?: string; to?: string };

export interface View {
  sort: Sort | null;
  filters: Filter[];
  q: string;
  cols: string[];
  /** The row open in the inspector or on the record page. */
  row: string | null;
}
