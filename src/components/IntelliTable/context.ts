import { createContext, useContext, type Dispatch } from 'react';
import type { Action, TableState } from '@/utils/state';

export type Surface = 'grid' | 'field';

export interface Editing {
  row: string;
  col: string;
  surface: Surface;
  /** Set when typing started the edit. */
  typed?: string;
}

/** A null row is the column header. */
export interface Selected {
  row: string | null;
  col: string;
}

export type Move = 'down' | 'right' | 'left';

export interface TableApi {
  state: TableState;
  dispatch: Dispatch<Action>;
  phone: boolean;
  /** True while the saved values are showing instead of the drafts. */
  comparing: boolean;
  editing: Editing | null;
  setEditing: (editing: Editing | null) => void;
  selected: Selected | null;
  select: (selected: Selected | null, focus?: boolean) => void;
  commit: (row: string, col: string, input: string) => void;
  /** Where Enter and Tab go after a commit. */
  moveFrom: (row: string, col: string, move: Move) => void;
  openRow: (row: string) => void;
  /** Brings a cell into view, showing its row or column if need be. */
  goTo: (row: string, col: string) => void;
  closeRow: () => void;
  /** A short message under one cell, also read out. */
  notice: { key: string; text: string } | null;
  say: (text: string, key?: string) => void;
}

export const TableContext = createContext<TableApi | null>(null);

export function useTableApi(): TableApi {
  const api = useContext(TableContext);
  if (!api) throw new Error('useTableApi needs a TableContext');
  return api;
}
