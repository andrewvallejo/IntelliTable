import { columnByKey, columns, defaultCols } from '@/columns';
import { codecs } from './codecs';
import { splitKey, withDraft } from './drafts';
import type { Drafts, Film, Filter, View } from '@/types/table';

// ?sort=rolls.desc&f=type.in.slide~bw;iso.gte.400&q=port&cols=stock,type&row=07&d=07.rolls:6
// Read it by eye. Defaults are left out.

const enc = (s: string) => encodeURIComponent(s);
const encItem = (s: string) => enc(s).replace(/~/g, '%7E');
const dec = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** A list value such as tags keeps `~` between its items. */
const encValue = (col: string, value: string) =>
  columnByKey.get(col)?.type === 'tags' ? value.split('~').map(encItem).join('~') : enc(value);

export function writeSearch(view: View, drafts: Drafts): string {
  const parts: string[] = [];
  if (view.sort) parts.push(`sort=${view.sort.key}.${view.sort.dir}`);
  const filters = view.filters.flatMap((f) => {
    if (f.kind === 'contains') return [`${f.key}.has.${enc(f.text)}`];
    if (f.kind === 'any') return [`${f.key}.in.${f.values.map(encItem).join('~')}`];
    return [
      ...(f.from === undefined ? [] : [`${f.key}.gte.${enc(f.from)}`]),
      ...(f.to === undefined ? [] : [`${f.key}.lte.${enc(f.to)}`]),
    ];
  });
  if (filters.length) parts.push(`f=${filters.join(';')}`);
  if (view.q) parts.push(`q=${enc(view.q)}`);
  if (view.cols.join() !== defaultCols.join()) parts.push(`cols=${view.cols.join()}`);
  if (view.row) parts.push(`row=${view.row}`);
  const d = Object.entries(drafts).map(([key, value]) => {
    const { row, col } = splitKey(key);
    return `${row}.${col}:${encValue(col, value)}`;
  });
  if (d.length) parts.push(`d=${d.join(';')}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export function readSearch(
  search: string,
  films: readonly Film[],
): { view: View; drafts: Drafts } {
  const raw = new Map(
    search.replace(/^\?/, '').split('&').filter(Boolean).map((part) => {
      const at = part.indexOf('=');
      return [part.slice(0, at), part.slice(at + 1)] as const;
    }),
  );
  const list = (name: string) => (raw.get(name) ?? '').split(';').filter(Boolean);

  const view: View = { sort: null, filters: [], q: dec(raw.get('q') ?? ''), cols: defaultCols, row: null };

  const [sortKey, dir] = (raw.get('sort') ?? '').split('.');
  if (columnByKey.has(sortKey) && (dir === 'asc' || dir === 'desc')) view.sort = { key: sortKey, dir };

  for (const item of list('f')) {
    const [key, op, ...rest] = item.split('.');
    const value = rest.join('.');
    const column = columnByKey.get(key);
    if (!column || !value) continue;
    const kind = codecs[column.type].filterKind;
    if (op === 'has' && kind === 'contains') {
      view.filters.push({ key, kind, text: dec(value) });
    } else if (op === 'in' && kind === 'any') {
      view.filters.push({ key, kind, values: value.split('~').map(dec) });
    } else if ((op === 'gte' || op === 'lte') && kind === 'range') {
      let range = view.filters.find(
        (f): f is Extract<Filter, { kind: 'range' }> => f.key === key && f.kind === 'range',
      );
      if (!range) view.filters.push((range = { key, kind }));
      range[op === 'gte' ? 'from' : 'to'] = dec(value);
    }
  }

  const cols = (raw.get('cols') ?? '').split(',').filter((k) => columnByKey.has(k));
  if (cols.length) view.cols = [columns[0].key, ...new Set(cols.filter((k) => k !== columns[0].key))];

  const row = raw.get('row');
  if (row && films.some((f) => f.id === row)) view.row = row;

  let drafts: Drafts = {};
  for (const item of list('d')) {
    const at = item.indexOf(':');
    const [id, col] = item.slice(0, at).split('.');
    const film = films.find((f) => f.id === id);
    if (at < 0 || !film || !columnByKey.has(col)) continue;
    const value = item.slice(at + 1);
    drafts = withDraft(
      drafts,
      film,
      col,
      columnByKey.get(col)!.type === 'tags' ? value.split('~').map(dec).join('~') : dec(value),
    );
  }

  return { view, drafts };
}
