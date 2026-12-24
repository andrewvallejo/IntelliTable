import { save, splitKey, withDraft, withoutDraft, type SaveResult } from './drafts';
import { draftState } from './draftState';
import { visibleRows } from './view';
import type { Drafts, Film, View } from '@/types/table';

/** Where the drafts on screen came from, which the tray says out loud. */
export type Origin = 'examples' | 'link' | 'own';

export interface TableState {
  films: readonly Film[];
  drafts: Drafts;
  view: View;
  /** Rows on screen. It holds still after an edit until the view changes. */
  order: string[];
  history: Drafts[];
  failed: SaveResult['failed'];
  origin: Origin;
  /** The drafts as they stood when Save was pressed, until it lands. */
  saving: Drafts | null;
  /** What the last save or discard has to say, until the next change. */
  note: string;
  discarded: Drafts | null;
}

export type Action =
  | { type: 'commit'; row: string; col: string; input: string }
  | { type: 'revert'; key: string }
  | { type: 'discard' }
  | { type: 'restore' }
  | { type: 'forget' }
  | { type: 'undo' }
  | { type: 'saving' }
  | { type: 'saved' }
  | { type: 'view'; view: Partial<View> }
  | { type: 'resort' };

export function createState(
  films: readonly Film[],
  view: View,
  drafts: Drafts,
  origin: Origin,
): TableState {
  return {
    films, drafts, view, origin,
    order: visibleRows(films, drafts, view),
    history: [], failed: {}, saving: null, note: '', discarded: null,
  };
}

/** A draft change: remembered for undo, and the visitor's own from here on. */
function change(state: TableState, drafts: Drafts): TableState {
  if (drafts === state.drafts) return state;
  return {
    ...state,
    drafts,
    history: [...state.history.slice(-99), state.drafts],
    origin: 'own',
    note: '',
    discarded: null,
  };
}

export function reducer(state: TableState, action: Action): TableState {
  switch (action.type) {
    case 'commit': {
      const film = state.films.find((f) => f.id === action.row);
      return film ? change(state, withDraft(state.drafts, film, action.col, action.input)) : state;
    }
    case 'revert':
      return change(state, withoutDraft(state.drafts, action.key));
    case 'discard': {
      const count = Object.keys(state.drafts).length;
      if (!count) return state;
      return {
        ...change(state, {}),
        discarded: state.drafts,
        note: `Discarded ${count}.`,
      };
    }
    case 'restore':
      return state.discarded ? change(state, { ...state.discarded, ...state.drafts }) : state;
    case 'forget':
      return state.discarded || state.note ? { ...state, discarded: null, note: '' } : state;
    case 'undo': {
      const previous = state.history.at(-1);
      if (!previous) return state;
      return {
        ...state,
        drafts: previous,
        history: state.history.slice(0, -1),
        origin: 'own',
        note: '',
        discarded: null,
      };
    }
    case 'saving': {
      const ready = Object.keys(state.drafts).some((key) => {
        const { row, col } = splitKey(key);
        return !draftState(state, state.films.find((f) => f.id === row)!, col).problem;
      });
      // With nothing to save, the key must not cost anyone their undo.
      if (state.saving || !ready) return state;
      return { ...state, saving: state.drafts, note: '', discarded: null };
    }
    case 'saved': {
      if (!state.saving) return state;
      // Only what was on screen at the press, and hasn't changed since.
      const sent = Object.fromEntries(
        Object.entries(state.saving).filter(([key, draft]) => state.drafts[key] === draft),
      );
      const result = save(state.films, sent);
      const drafts = { ...state.drafts };
      for (const key of result.saved) delete drafts[key];
      return {
        ...state,
        films: result.films,
        drafts,
        failed: result.failed,
        history: result.saved.length ? [] : state.history,
        saving: null,
        origin: 'own',
        // Never "Saved 0": what needs fixing speaks for itself.
        note: result.saved.length ? `Saved ${result.saved.length}.` : '',
      };
    }
    case 'view': {
      const view = { ...state.view, ...action.view };
      const reorder = 'sort' in action.view || 'filters' in action.view || 'q' in action.view;
      return { ...state, view, order: reorder ? visibleRows(state.films, state.drafts, view) : state.order };
    }
    case 'resort':
      return { ...state, order: visibleRows(state.films, state.drafts, state.view) };
  }
}
