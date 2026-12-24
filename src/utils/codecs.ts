import type { CellType, TableCell } from '@/types/cell';
import type { ColumnMeta } from '@/types/column';
import type { Film } from '@/types/table';

/** The rules of one cell type. Drafts, saved values and links all pass through here. */
export interface Codec {
  /** Typed text to canonical draft text. Unreadable input comes back as typed. */
  parse: (input: string, column: ColumnMeta, film: Film) => string;
  /** A saved value as canonical draft text. */
  format: (value: TableCell) => string;
  /** A valid draft as the value to save. */
  value: (draft: string) => TableCell;
  /** Why this draft can't be saved, in words, or null. */
  validate: (draft: string, column: ColumnMeta, film: Film) => string | null;
  filterKind: 'contains' | 'any' | 'range';
  align: 'left' | 'right';
}

const asText = (value: TableCell) => (value === null ? '' : String(value));

/** Reads "$1,200", "13,50" and " 7 " as numbers. */
export function readNumber(input: string): number | null {
  let s = input.replace(/\s/g, '').replace(/^\$/, '');
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else if (/^\d*,\d{1,2}$/.test(s)) s = s.replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}

const whole = (draft: string, max: number) =>
  /^\d+$/.test(draft) && Number(draft) <= max ? null : `Use a whole number, 0 to ${max}.`;

const numberText = (input: string) => {
  const n = readNumber(input);
  return n === null ? input.trim() : String(n);
};

const text: Codec = {
  parse: (input) => input.trim(),
  format: asText,
  value: (d) => d,
  validate: (d) =>
    d.length >= 1 && d.length <= 80 ? null : `Needs 1 to 80 characters. This has ${d.length}.`,
  filterKind: 'contains',
  align: 'left',
};

const oneOf = (filterKind: Codec['filterKind']): Codec => ({
  parse: (input, column) => {
    const wanted = input.trim().toLowerCase();
    const hit = column.options?.find(
      (o) => o.id.toLowerCase() === wanted || o.label.toLowerCase() === wanted,
    );
    return hit ? hit.id : input.trim();
  },
  format: asText,
  value: (d) => d,
  validate: (d, column) =>
    column.options?.some((o) => o.id === d) ? null : 'Pick one of the options.',
  filterKind,
  align: 'left',
});

export const splitTags = (draft: string) => (draft ? draft.split('~') : []);

export const codecs: Record<CellType, Codec> = {
  text,
  link: {
    ...text,
    validate: (d) => {
      if (d === '') return null;
      try {
        if (d.startsWith('https://') && new URL(d).hostname) return null;
      } catch {
        // Falls through to the message.
      }
      return 'Start a full address with https://';
    },
  },
  number: {
    parse: numberText,
    format: asText,
    value: Number,
    validate: (d) => whole(d, 99),
    filterKind: 'range',
    align: 'right',
  },
  currency: {
    parse: (input) => {
      const n = readNumber(input);
      if (n === null) return input.trim();
      // More than two decimals stays as typed, so validation can say so.
      return Math.abs(n * 100 - Math.round(n * 100)) < 1e-9 ? n.toFixed(2) : String(n);
    },
    format: (v) => Number(v).toFixed(2),
    value: Number,
    validate: (d) =>
      /^\d+(\.\d{1,2})?$/.test(d) && Number(d) <= 200
        ? null
        : 'Use an amount from 0 to 200, to the cent.',
    filterKind: 'range',
    align: 'right',
  },
  boolean: {
    parse: (input) => input.trim(),
    format: (v) => (v ? '1' : '0'),
    value: (d) => d === '1',
    validate: (d) => (d === '1' || d === '0' ? null : 'Yes or no only.'),
    filterKind: 'any',
    align: 'left',
  },
  date: {
    parse: (input) => input.trim(),
    format: asText,
    value: (d) => d,
    validate: (d) => {
      const real =
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        !Number.isNaN(Date.parse(d)) &&
        new Date(d).toISOString().startsWith(d);
      const year = Number(d.slice(0, 4));
      return real && year >= 2015 && year <= 2040
        ? null
        : 'Not a real date. Use one from 2015 to 2040.';
    },
    filterKind: 'range',
    align: 'left',
  },
  tags: {
    // Saved tags keep their order, so taking one off and putting it back changes nothing.
    parse: (input, column, film) => {
      const tags = new Set(input.split('~').map((t) => t.trim()).filter(Boolean));
      const saved = splitTags(codecs.tags.format(film[column.key])).filter((t) => tags.has(t));
      return [...new Set([...saved, ...tags])].join('~');
    },
    format: (v) => (Array.isArray(v) ? v.join('~') : ''),
    value: splitTags,
    validate: (d) => {
      const tags = splitTags(d);
      return tags.length <= 4 && tags.every((t) => t.length <= 16)
        ? null
        : 'At most 4 tags, 16 characters each.';
    },
    filterKind: 'any',
    align: 'left',
  },
  rating: {
    parse: numberText,
    format: asText,
    value: Number,
    validate: (d) => whole(d, 5),
    filterKind: 'range',
    align: 'left',
  },
  progress: {
    parse: numberText,
    format: asText,
    value: (d) => (d === '' ? null : Number(d)),
    validate: (d, _column, film) => (d === '' ? null : whole(d, film.rollTotal)),
    filterKind: 'range',
    align: 'left',
  },
  select: oneOf('any'),
  avatar: oneOf('contains'),
};
