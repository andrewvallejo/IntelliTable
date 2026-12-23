import { useLayoutEffect, useRef, type RefObject } from 'react';
import { EASE, reducedMotion } from '@/utils/motion';

/**
 * First, last, invert, play. When `signature` changes, everything matching
 * `selector` travels from where it was to where it is, and newcomers fade in.
 * Only transform and opacity move.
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
      if (was === undefined) node.animate([{ opacity: 0 }, { opacity: 1 }], 120);
      else if (was !== now) {
        const from = axis === 'y' ? `0 ${was - now}px` : `${was - now}px 0`;
        node.animate([{ translate: from }, { translate: '0 0' }], { duration, easing: EASE });
      }
    }
  });
}
