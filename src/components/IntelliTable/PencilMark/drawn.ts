// Which drafts have already been drawn. A mark draws on once, when the draft is
// made: never again for a re-render, a scroll, a sort or a second view of it.
const drawn = new Set<string>();

export const isFresh = (id: string) => !drawn.has(id);

export const settle = (id: string) => {
  drawn.add(id);
};

/** Drafts that arrived with a link or a reload were made earlier: no drawing. */
export const alreadyDrawn = (ids: string[]) => ids.forEach(settle);

/** A draft that has gone may be drawn again if it is made again. */
export const forgetExcept = (live: Readonly<Record<string, string>>) => {
  for (const id of drawn) if (!(id in live)) drawn.delete(id);
};
