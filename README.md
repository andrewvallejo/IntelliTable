<h1 align="center">IntelliTable</h1>
<p align="center"><em>Columns are configured, not hand-coded. Edits are drafts until you save them. Every view has a link.</em></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/CSS_Modules-1572B6?style=for-the-badge&logo=css3&logoColor=white" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/darkroom.webp" />
    <img src="docs/lightbox.webp" alt="Two numbers are changed and marked in pencil, compared with the saved values, then saved" />
  </picture>
</p>

---

## Add a column

Give the rows a field, in [`src/types/table.ts`](src/types/table.ts) and
[`src/assets/films.ts`](src/assets/films.ts). Its column is then one line in
[`src/columns.ts`](src/columns.ts):

```ts
{ key: 'rolls', type: 'number', header: 'Rolls', width: 64, tier: 2, order: ['fewest first', 'most first'] },
```

---

## Add a cell type

One entry in [the registry](src/components/IntelliTable/IntelliCell/Cells/index.ts), with its
rules beside the others in [`src/utils/codecs.ts`](src/utils/codecs.ts) and its name in
[`src/types/cell.ts`](src/types/cell.ts):

```ts
number: { View: NumberCell, Editor: TextEditor, ...codecs.number },
```

That is `{ View, Editor, parse, format, value, validate, filterKind, align }`. The last six have
no UI in them, and TypeScript asks for any you leave out.

---

## Drafts stay apart from saved data

Saved rows are never changed by an edit. Drafts are a separate map of `row:column` to text,
and what you see is saved plus drafts. Saving applies only what was there when you pressed
Save. An invalid value stays a draft with its reason, and undo is a snapshot of the map.

---

## The link is the view

Sort, filters, find, columns, the open row, and unsaved drafts are all in the address:

```
?sort=rolls.desc&f=type.in.slide~bw;iso.gte.400&q=port&row=07&d=07.rolls:6;12.rating:4
```

---

## Keyboard

| Keys | What they do |
| --- | --- |
| Arrows, Home, End | Move |
| Enter, F2, or just type | Edit |
| Tab, Shift+Tab | Commit and move |
| Esc | Close, cancel, clear |
| Space | Toggle yes or no |
| 0 to 5, Shift+← → | Set a rating |
| ⌘/Ctrl+Enter | Open the row |
| ⌘/Ctrl+Backspace | Revert the cell |
| ⌘/Ctrl+Z | Undo a draft change |
| ⌘/Ctrl+S | Save |
| Hold `\` | Show saved values |
| / | Find a stock |
| ↑ from the top row, then Enter | Column menu |
| Alt+← → on a header | Move the column |
| ? | This list, in the app |

The sample shelf is "The fridge": stock, maker, type, and ISO are real. The shelf, the prices,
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
