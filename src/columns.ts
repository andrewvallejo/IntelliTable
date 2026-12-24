import type { ColumnMeta, Option } from '@/types/column';

const named = (...names: string[]): Option[] =>
  names.map((name) => ({ id: name, label: name }));

const AZ = ['A to Z', 'Z to A'] as const;

/** Every column the table has. Once the rows have a field, adding it here is the whole job. */
export const columns: readonly ColumnMeta[] = [
  { key: 'stock', type: 'text', header: 'Stock', width: 232, tier: 1, order: AZ },
  { key: 'maker', type: 'select', header: 'Maker', width: 116, tier: 3, order: AZ,
    options: named('Kodak', 'Ilford', 'Fujifilm', 'CineStill', 'Foma', 'Lomography', 'House') },
  { key: 'type', type: 'select', header: 'Type', width: 140, tier: 2, order: AZ,
    options: [
      { id: 'color', label: 'Color negative', glyph: 'dot' },
      { id: 'slide', label: 'Slide', glyph: 'square' },
      { id: 'bw', label: 'Black & white', glyph: 'ring' },
    ] },
  { key: 'iso', type: 'number', header: 'ISO', width: 64, tier: 2,
    readOnly: 'Box speed is a fact. Read-only.', order: ['slowest first', 'fastest first'] },
  { key: 'rolls', type: 'number', header: 'Rolls', width: 64, tier: 2,
    order: ['fewest first', 'most first'] },
  { key: 'paid', type: 'currency', header: 'Paid', width: 84, tier: 3,
    order: ['cheapest first', 'most expensive first'] },
  { key: 'bestBefore', type: 'date', header: 'Best before', width: 148, tier: 2,
    order: ['soonest first', 'latest first'] },
  { key: 'onRoll', type: 'progress', header: 'On the roll', width: 136, tier: 3,
    order: ['least shot first', 'most shot first'] },
  { key: 'rating', type: 'rating', header: 'Rating', width: 100, tier: 3,
    order: ['lowest first', 'highest first'] },
  { key: 'goodFor', type: 'tags', header: 'Good for', width: 216, tier: 3, order: AZ },
  { key: 'keeper', type: 'avatar', header: 'Keeper', width: 150, tier: 3, order: AZ, hidden: true,
    options: named('Odile V.', 'Tomás R.', 'Wen L.', 'Priya S.', 'Bram K.') },
  { key: 'cold', type: 'boolean', header: 'Cold stored', width: 112, tier: 3, hidden: true,
    order: ['warm first', 'cold first'] },
  { key: 'site', type: 'link', header: 'Maker’s site', width: 150, tier: 3, order: AZ, hidden: true },
];

export const columnByKey = new Map<string, ColumnMeta>(columns.map((c) => [c.key, c]));

export const defaultCols: string[] = columns.filter((c) => !c.hidden).map((c) => c.key);
