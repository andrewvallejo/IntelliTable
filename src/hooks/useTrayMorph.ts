import { useEffect, useLayoutEffect, useRef } from 'react';
import { EASE, EASE_TRAY, reducedMotion } from '@/utils/motion';

/**
 * One object that changes size. The review list is always inside; the tray's
 * height decides how much of it shows, anchored at the bottom so the moving
 * edge reveals it. When what the bar says changes, old and new cross-fade.
 */
export function useTrayMorph(open: boolean, saying: string) {
  const tray = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const size = useRef<{ width: number; height: number; open: boolean } | null>(null);
  const before = useRef<{ saying: string; words: string; copy: HTMLElement } | null>(null);
  const isOpen = useRef(open);

  const measure = useRef(() => {
    const outer = tray.current!;
    const next = {
      width: inner.current!.offsetWidth,
      height: bar.current!.offsetHeight + (isOpen.current ? (sheet.current?.offsetHeight ?? 0) : 0),
      open: isOpen.current,
    };
    const last = size.current;
    size.current = next;
    if (last && last.width === next.width && last.height === next.height) return;
    const running = outer.getAnimations().filter((a) => a.id === 'morph');
    // Start from what is on screen, even part way through the last change.
    const from = running.length ? { width: outer.offsetWidth, height: outer.offsetHeight } : last;
    running.forEach((a) => a.cancel());
    outer.style.height = `${next.height}px`;
    if (!from || reducedMotion()) return;
    const review = last!.open !== next.open;
    outer.animate(
      [
        { width: `${from.width}px`, height: `${from.height}px` },
        { width: `${next.width}px`, height: `${next.height}px` },
      ],
      { duration: review ? (next.open ? 280 : 220) : 320, easing: review ? EASE : EASE_TRAY, id: 'morph' },
    );
  });

  useLayoutEffect(() => {
    isOpen.current = open;
    measure.current();
  });

  useEffect(() => {
    const watch = new ResizeObserver(() => measure.current());
    watch.observe(inner.current!);
    return () => watch.disconnect();
  }, []);

  useLayoutEffect(() => {
    const now = bar.current!;
    const words = label.current?.textContent ?? '';
    const last = before.current;
    before.current = { saying, words, copy: now.cloneNode(true) as HTMLElement };
    if (!last) return;
    if (last.saying !== saying) {
      // The old line stays on top while the new one arrives: never a blank strip.
      const old = last.copy;
      for (const node of [old, ...old.querySelectorAll('*')]) {
        for (const name of node.getAttributeNames()) {
          if (name.startsWith('data-') || name.startsWith('aria-')) node.removeAttribute(name);
        }
      }
      old.setAttribute('aria-hidden', 'true');
      old.inert = true;
      Object.assign(old.style, { position: 'absolute', bottom: '0', left: '0', right: '0' });
      tray.current!.append(old);
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }).finished.finally(() => old.remove());
      now.animate([{ opacity: 0 }, { opacity: 1 }], 120);
    } else if (last.words !== words && !reducedMotion()) {
      label.current?.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], 160);
    }
  });

  return { tray, inner, bar, sheet, label };
}
