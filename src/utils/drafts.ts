import { columnByKey } from '@/columns';
import { codecs } from './codecs';
import type { Drafts, Film } from '@/types/table';

// The one rule: saved rows are never changed by an edit. Drafts sit beside
// them, and what you see is saved plus drafts.

export const cellKey = (row: string, col: string) => `${row}:${col}`;

export const splitKey = (key: string) => {
  const [row, col] = key.split(':');
  return { row, col };
};

export function savedText(film: Film, col: string): string {
  const column = columnByKey.get(col)!;
  return codecs[column.type].format(film[column.key]);
}

export const seenText = (film: Film, col: string, drafts: Drafts) =>
  drafts[cellKey(film.id, col)] ?? savedText(film, col);

/** The drafts after one commit. Committing the saved value removes the draft. */
export function withDraft(drafts: Drafts, film: Film, col: string, input: string): Drafts {
  const column = columnByKey.get(col);
  if (!column || column.readOnly) return drafts;
  const key = cellKey(film.id, col);
  const value = codecs[column.type].parse(input, column, film);
  if (value === savedText(film, col)) return withoutDraft(drafts, key);
  return drafts[key] === value ? drafts : { ...drafts, [key]: value };
}

export function withoutDraft(drafts: Drafts, key: string): Drafts {
  if (!(key in drafts)) return drafts;
  const next = { ...drafts };
  delete next[key];
  return next;
}

export function problemWith(film: Film, col: string, draft: string): string | null {
  const column = columnByKey.get(col)!;
  // Read-only values are facts, never drafts, so the edit rules don't apply.
  return column.readOnly ? null : codecs[column.type].validate(draft, column, film);
}

function valueFrom(draft: string, col: string): Film[keyof Film] {
  switch (columnByKey.get(col)!.type) {
    case 'number':
    case 'currency':
    case 'rating':
      return Number(draft);
    case 'progress':
      return draft === '' ? null : Number(draft);
    case 'boolean':
      return draft === '1';
    case 'tags':
      return draft ? draft.split('~') : [];
    default:
      return draft;
  }
}

export const TAKEN = 'Not saved: that name is already on the shelf';

export interface SaveResult {
  films: readonly Film[];
  drafts: Drafts;
  /** Drafts the pretend server refused, by cell. */
  failed: Record<string, { draft: string; message: string }>;
  saved: string[];
}

/** Valid drafts become saved values. Invalid and refused ones stay drafts. */
export function save(films: readonly Film[], drafts: Drafts): SaveResult {
  const next = new Map(films.map((f) => [f.id, f]));
  const left: Record<string, string> = {};
  const failed: SaveResult['failed'] = {};
  const saved: string[] = [];

  for (const [key, draft] of Object.entries(drafts)) {
    const { row, col } = splitKey(key);
    const film = next.get(row)!;
    const taken =
      col === 'stock' &&
      [...next.values()].some(
        (f) => f.id !== row && f.stock.toLowerCase() === draft.toLowerCase(),
      );
    if (problemWith(film, col, draft)) left[key] = draft;
    else if (taken) {
      left[key] = draft;
      failed[key] = { draft, message: TAKEN };
    } else {
      next.set(row, { ...film, [col]: valueFrom(draft, col) });
      saved.push(key);
    }
  }

  return { films: [...next.values()], drafts: left, failed, saved };
}
