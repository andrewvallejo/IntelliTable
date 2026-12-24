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

export const TAKEN = 'Not saved: that name is already on the shelf';

export interface SaveResult {
  films: readonly Film[];
  drafts: Drafts;
  /** Drafts the pretend server refused, by cell. */
  failed: Record<string, { draft: string; message: string }>;
  saved: string[];
}

/**
 * Rows whose new name would be on the shelf twice. Renames are judged together,
 * because one can free the name another needs, as when two stocks swap.
 */
function clashes(films: readonly Film[], renames: ReadonlyMap<string, string>): Set<string> {
  const refused = new Set<string>();
  const renamed = (f: Film) => renames.has(f.id) && !refused.has(f.id);
  const name = (f: Film) => (renamed(f) ? renames.get(f.id)! : f.stock).toLowerCase();
  const next = () =>
    films.find((f, i) =>
      renamed(f) && films.some((g, j) => g !== f && name(g) === name(f) && (j < i || !renamed(g))),
    );
  for (let film = next(); film; film = next()) refused.add(film.id);
  return refused;
}

/** Valid drafts become saved values. Invalid and refused ones stay drafts. */
export function save(films: readonly Film[], drafts: Drafts): SaveResult {
  const next = new Map(films.map((f) => [f.id, f]));
  const left: Record<string, string> = {};
  const failed: SaveResult['failed'] = {};
  const saved: string[] = [];

  const entries = Object.entries(drafts).map(([key, draft]) => {
    const { row, col } = splitKey(key);
    return { key, draft, row, col, valid: !problemWith(next.get(row)!, col, draft) };
  });
  const refused = clashes(
    films,
    new Map(entries.filter((e) => e.valid && e.col === 'stock').map((e) => [e.row, e.draft])),
  );

  for (const { key, draft, row, col, valid } of entries) {
    if (!valid) left[key] = draft;
    else if (col === 'stock' && refused.has(row)) {
      left[key] = draft;
      failed[key] = { draft, message: TAKEN };
    } else {
      const { type } = columnByKey.get(col)!;
      next.set(row, { ...next.get(row)!, [col]: codecs[type].value(draft) });
      saved.push(key);
    }
  }

  return { films: [...next.values()], drafts: left, failed, saved };
}
