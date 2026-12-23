import { cellKey, problemWith } from './drafts';
import type { TableState } from './state';
import type { Film } from '@/types/table';

/** The draft on a cell, if any, and why it can't be saved. */
export function draftState(state: TableState, film: Film, col: string) {
  const key = cellKey(film.id, col);
  const draft = state.drafts[key];
  if (draft === undefined) return { key, draft, problem: null };
  const refused = state.failed[key]?.draft === draft ? state.failed[key].message : null;
  return { key, draft, problem: problemWith(film, col, draft) ?? refused };
}
