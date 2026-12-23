<h1 align="center">IntelliTable</h1>
<p align="center"><em>Columns are configured, not hand-coded. Edits are drafts until you save them. Every view has a link.</em></p>

## One config, one entry per cell type

A column is a line in [`src/columns.ts`](src/columns.ts):

```ts
{ key: 'rolls', type: 'number', header: 'Rolls', width: 64, tier: 2,
  order: ['fewest first', 'most first'] },
```

A cell type is one entry in [`the registry`](src/components/IntelliTable/IntelliCell/Cells/index.ts):

```ts
/** One entry per cell type: how it looks, edits, reads, checks and filters. */
export const cells: Record<CellType, CellEntry> = {
  number: { View: NumberCell, Editor: TextEditor, ...codecs.number },
  date: { View: DateCell, Editor: DateEditor, ...codecs.date },
  // text, link, currency, boolean, tags, select, avatar, rating, progress
};
```

Each entry is `{ View, Editor, parse, format, validate, filterKind, align }`. The last
five are plain functions and values in [`src/utils/codecs.ts`](src/utils/codecs.ts), with no UI in them.

**Drafts stay apart from saved data.** Saved rows are never changed by an edit. Drafts are a
separate map of `row:column` to text, what you see is saved plus drafts, and undo is a
snapshot of that map. An invalid value is kept and explained, never dropped.

**The link is the view.** Sort, filters, find, columns, the open row and your unsaved drafts
are all in the address, readable by eye:

```
?sort=rolls.desc&f=type.in.slide~bw;iso.gte.400&q=port&row=07&d=07.rolls:6;12.rating:4
```

The sample shelf is "The fridge": stock, maker, type and ISO are real. The shelf, the prices
and the people are made up. Roll 25 is ours. Saves are pretend and last until you reload.

---

## Getting Started

```bash
# Clone the repo
git clone https://github.com/andrewvallejo/intellitable.git
cd intellitable

# Install dependencies
pnpm install

# Run the dev server
pnpm dev
```
