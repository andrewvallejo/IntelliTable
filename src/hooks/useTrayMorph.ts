import { useLayoutEffect, useRef } from 'react';
import { EASE_TRAY, reducedMotion } from '@/utils/motion';

/**
 * One object that changes size: the tray animates to whatever its contents
 * measure, anchored at the bottom, and the new contents fade in after it.
 */
export function useTrayMorph(phase: string, summary: string) {
  const tray = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const size = useRef<{ width: number; height: number } | null>(null);
  const said = useRef({ phase, summary });

  useLayoutEffect(() => {
    const outer = tray.current!;
    const next = { width: inner.current!.offsetWidth, height: inner.current!.offsetHeight };
    const last = size.current;
    size.current = next;
    if (!last || (last.width === next.width && last.height === next.height)) return;
    const running = outer.getAnimations().filter((a) => a.id === 'morph');
    // Start from what is on screen, even part way through the last change.
    const from = running.length ? { width: outer.offsetWidth, height: outer.offsetHeight } : last;
    running.forEach((a) => a.cancel());
    if (reducedMotion()) return;
    outer.animate(
      [
        { width: `${from.width}px`, height: `${from.height}px` },
        { width: `${next.width}px`, height: `${next.height}px` },
      ],
      { duration: 320, easing: EASE_TRAY, id: 'morph' },
    );
  });

  useLayoutEffect(() => {
    const before = said.current;
    said.current = { phase, summary };
    const group = (p: string) => (p === 'confirm' || p === 'empty' ? p : 'drafts');
    const fade = (delay: number) => ({ duration: 120, delay, fill: 'backwards' as const });
    if (group(before.phase) !== group(phase)) {
      inner.current!.animate([{ opacity: 0 }, { opacity: 1 }], fade(reducedMotion() ? 0 : 100));
    } else if (before.summary !== summary && !reducedMotion()) {
      label.current?.animate(
        [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }],
        160,
      );
    }
  }, [phase, summary]);

  return { tray, inner, label };
}
