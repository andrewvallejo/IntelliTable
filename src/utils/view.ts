import { columnByKey, columns } from '@/columns';
import { codecs, readNumber, splitTags } from './codecs';
import { problemWith, seenText } from './drafts';
import type { ColumnMeta, Option } from '@/types/column';
import type { Drafts, Film, Filter, Sort } from '@/types/table';

const yesNo: readonly Option[] = [{ id: '1', label: 'Cold stored' }, { id: '0', label: 'Not cold stored' }];

/** What an "any of" filter can pick from. Tags are open-ended, so they have none. */
export const optionsOf = (column: ColumnMeta) => (column.type === 'boolean' ? yesNo : column.options);

export const labelOf = (column: ColumnMeta, id: string) =>
  column.options?.find((o) => o.id === id)?.label ?? id;

const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

/** Reads 2027-03, 3/2027 and Mar 2027. Not every browser has a month picker. */
function readMonth(text: string): string | undefined {
  // A link carries the whole date, and only its month counts.
  const typed = text.trim().replace(/^(\d{4}-\d{2})-\d{2}$/, '$1');
  const [, first, last] = typed.match(/^(\d{4}|\d{1,2}|[a-z]{3,9})[-/. ]+(\d{4}|\d{1,2})$/i) ?? [];
  if (!first) return undefined;
  const [month, year] = first.length === 4 && /\d/.test(first) ? [last, first] : [first, last];
  const at = /\d/.test(month)
    ? Number(month)
    : months.findIndex((m) => month.toLowerCase().startsWith(m.toLowerCase())) + 1;
  return year.length === 4 && at >= 1 && at <= 12 ? `${year}-${String(at).padStart(2, '0')}-01` : undefined;
}

/** One end of a range, typed or from a link, in the form filters compare. */
export function readBound(column: ColumnMeta, text: string): string | undefined {
  if (column.type === 'date') return readMonth(text);
  const n = readNumber(text);
  return n === null ? undefined : String(n);
}

export const monthYear = (date: string) => {
  const d = new Date(date);
  return `${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export const siteName = (address: string) => new URL(address).hostname.replace(/^www\./, '');

/** What was searched for, cut where it stops being readable. */
export const quoted = (text: string) => {
  const letters = [...text];
  return `“${letters.length > 40 ? `${letters.slice(0, 40).join('')}…` : text}”`;
};

/** What a filter or the find box matches against. */
const words = (column: ColumnMeta, text: string) =>
  column.type === 'tags' ? splitTags(text).join(' ') : labelOf(column, text);

export function matches(film: Film, filter: Filter, drafts: Drafts): boolean {
  const column = columnByKey.get(filter.key);
  if (!column) return true;
  const value = seenText(film, filter.key, drafts);
  if (filter.kind === 'contains') {
    return words(column, value).toLowerCase().includes(filter.text.toLowerCase());
  }
  if (filter.kind === 'any') {
    const have = column.type === 'tags' ? splitTags(value) : [value];
    return filter.values.some((v) => have.includes(v));
  }
  if (value === '' || problemWith(film, filter.key, value)) return false;
  // Dates are compared by month, as the sentence says them: "to Mar 2027" is all of March.
  const at = (s: string) => (column.type === 'date' ? Date.parse(s.slice(0, 7)) : Number(s));
  return (
    (filter.from === undefined || at(value) >= at(filter.from)) &&
    (filter.to === undefined || at(value) <= at(filter.to))
  );
}

/** Empty values sort last in both directions. */
function compare(a: string, b: string, column: ColumnMeta, flip: number) {
  if (a === b) return 0;
  if (a === '') return 1;
  if (b === '') return -1;
  if (codecs[column.type].filterKind === 'range' && column.type !== 'date') {
    const x = Number(a);
    const y = Number(b);
    if (Number.isNaN(x)) return 1;
    if (Number.isNaN(y)) return -1;
    return (x - y) * flip;
  }
  return words(column, a).localeCompare(words(column, b), 'en', { numeric: true }) * flip;
}

/** The ids of the rows to show, in order. */
export function visibleRows(
  films: readonly Film[],
  drafts: Drafts,
  view: { sort: Sort | null; filters: Filter[]; q: string },
): string[] {
  const q = view.q.trim().toLowerCase();
  const rows = films.filter(
    (film) =>
      view.filters.every((f) => matches(film, f, drafts)) &&
      (!q || seenText(film, 'stock', drafts).toLowerCase().includes(q)),
  );
  const column = view.sort && columnByKey.get(view.sort.key);
  if (view.sort && column) {
    const { key, dir } = view.sort;
    rows.sort((a, b) =>
      compare(seenText(a, key, drafts), seenText(b, key, drafts), column, dir === 'asc' ? 1 : -1),
    );
  }
  return rows.map((f) => f.id);
}

export const nextSort = (sort: Sort | null, key: string): Sort | null =>
  sort?.key !== key ? { key, dir: 'asc' } : sort.dir === 'asc' ? { key, dir: 'desc' } : null;

const lower = (column: ColumnMeta) =>
  column.header === 'ISO' ? 'ISO' : column.header.toLowerCase();

const orList = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;

/** A filter as the words that go in the view sentence. */
export function filterPhrase(filter: Filter): string {
  const column = columnByKey.get(filter.key) ?? columns[0];
  if (filter.kind === 'contains') return `${lower(column)} matching ${quoted(filter.text)}`;
  if (filter.kind === 'any') {
    if (column.type === 'boolean') {
      return filter.values.length > 1
        ? 'cold stored or not'
        : filter.values[0] === '1' ? 'cold stored' : 'not cold stored';
    }
    const names = filter.values.map((v) => labelOf(column, v));
    if (column.key === 'type') return orList(names.map((n) => n.toLowerCase()));
    if (column.key === 'goodFor') return `good for ${orList(names)}`;
    return orList(names);
  }
  const show = (v: string) =>
    column.type === 'date' ? monthYear(v) : column.type === 'currency' ? `$${v}` : v;
  const name = column.type === 'rating' ? 'rated' : lower(column);
  const { from, to } = filter;
  if (from !== undefined && to !== undefined) return `${name} ${show(from)} to ${show(to)}`;
  if (from !== undefined) {
    return column.type === 'date' ? `${name} ${show(from)} or later` : `${name} ${show(from)} and up`;
  }
  if (to !== undefined) {
    return column.type === 'date' ? `${name} ${show(to)} or earlier` : `${name} up to ${show(to)}`;
  }
  return name;
}

export function sortPhrase(sort: Sort): string {
  const column = columnByKey.get(sort.key)!;
  return `${lower(column)}, ${column.order[sort.dir === 'asc' ? 0 : 1]}`;
}

/** A value in the words the screen uses, for lists and labels. */
export function plain(col: string, text: string, film: Film) {
  const column = columnByKey.get(col)!;
  if (text === '') return column.type === 'date' ? 'no date' : '—';
  switch (column.type) {
    case 'boolean':
      return text === '1' ? 'yes' : 'no';
    case 'tags':
      return text.split('~').join(', ');
    case 'date':
      return Number.isNaN(Date.parse(text)) ? text : monthYear(text);
    case 'currency':
      return Number.isNaN(Number(text)) ? text : `$${text}`;
    case 'progress':
      return `${text} of ${film.rollTotal}`;
    default:
      return labelOf(column, text);
  }
}
