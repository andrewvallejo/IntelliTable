import { useLayoutEffect, useRef, type RefObject } from 'react';
import { EASE, reducedMotion } from '@/utils/motion';

/**
 * First, last, invert, play. When `signature` changes, everything matching
 * `selector` travels from where it is on screen to its new place, and newcomers
 * fade in. Only transform and opacity move.
 */
export function useFlip(
  root: RefObject<HTMLElement | null>,
  selector: string,
  signature: string,
  axis: 'x' | 'y',
  duration: number,
) {
  const last = useRef({ signature, at: new Map<HTMLElement, number>() });

  useLayoutEffect(() => {
    const nodes = [...(root.current?.querySelectorAll<HTMLElement>(selector) ?? [])];
    const at = new Map(nodes.map((n) => [n, axis === 'y' ? n.offsetTop : n.offsetLeft]));
    const before = last.current;
    last.current = { signature, at };
    if (before.signature === signature || !before.at.size || reducedMotion()) return;
    for (const [node, now] of at) {
      const was = before.at.get(node);
      if (was === undefined) {
        node.animate([{ opacity: 0 }, { opacity: 1 }], 120);
        continue;
      }
      // Still part way through the last move: start from there.
      const running = node.getAnimations().filter((a) => a.id === 'travel');
      const parts = running.length ? getComputedStyle(node).translate.split(' ') : [];
      const under = parseFloat((axis === 'y' ? parts[1] : parts[0]) ?? '0') || 0;
      running.forEach((a) => a.cancel());
      const from = was + under - now;
      if (!from) continue;
      const travel = node.animate(
        [{ translate: axis === 'y' ? `0 ${from}px` : `${from}px 0` }, { translate: '0 0' }],
        { duration, easing: EASE, id: 'travel' },
      );
      if (axis !== 'y') continue;
      node.dataset.travel = from > 0 ? 'up' : 'down';
      travel.onfinish = () => delete node.dataset.travel;
    }
  });
}
