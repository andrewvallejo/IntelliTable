import { useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Lets something that has been removed leave: a lifeless copy of it stays for
 * the length of the animation.
 */
export function useLeave(ref: RefObject<HTMLElement | null>, frames: () => Keyframe[], ms: number) {
  const out = useRef(frames);
  useLayoutEffect(() => {
    out.current = frames;
  });

  useLayoutEffect(() => {
    const node = ref.current;
    return () => {
      if (!node) return;
      const copy = node.cloneNode(true) as HTMLElement;
      const ways = out.current;
      queueMicrotask(() => {
        if (node.isConnected) return;
        for (const n of [copy, ...copy.querySelectorAll('*')]) {
          for (const name of n.getAttributeNames()) {
            if (name === 'role' || name.startsWith('data-') || name.startsWith('aria-')) n.removeAttribute(name);
          }
        }
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        document.body.append(copy);
        copy.animate(ways(), { duration: ms, fill: 'forwards' }).finished.finally(() => copy.remove());
      });
    };
  }, [ref, ms]);
}
