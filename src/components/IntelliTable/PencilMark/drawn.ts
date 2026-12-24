import { reducedMotion } from '@/utils/motion';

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

// The examples of a first visit are drawn late and one after another, so they
// are seen being drawn. Keyed by cell for marks and by row for dashes.
const intro = new Map<string, number>();

export function introduce(ids: string[]) {
  if (reducedMotion()) return alreadyDrawn(ids);
  ids.forEach((id, i) => {
    intro.set(id, i);
    intro.set(id.split(':')[0], i);
  });
}

export const introPlace = (id: string) => intro.get(id);

export const introDone = (id: string) => {
  intro.delete(id);
};

// Marks that go in the same moment wipe off one after another, in reading order.
let leaving: Element[] = [];

export function wipe(mark: Element) {
  if (!leaving.length) {
    queueMicrotask(() => {
      const all = leaving.sort((a, b) =>
        a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
      leaving = [];
      const apart = Math.min(40, 320 / Math.max(1, all.length - 1));
      all.forEach((node, i) =>
        node.animate(
          [{ clipPath: 'inset(-4px 0 -4px 0)' }, { clipPath: 'inset(-4px 0 -4px 100%)' }],
          { duration: 240, delay: i * apart, fill: 'forwards', easing: 'cubic-bezier(0.2, 0, 0, 1)' },
        ),
      );
    });
  }
  leaving.push(mark);
}
