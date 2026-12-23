import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { reducedMotion } from '@/utils/motion';
import styles from './Popover.module.css';

interface Props {
  anchor: Element | null;
  label: string;
  /** A bottom sheet on the phone. */
  sheet?: boolean;
  width?: number;
  onClose: (reason: 'outside' | 'escape') => void;
  children: ReactNode;
}

/** A loose sheet lying on top: under its control, or up from the bottom. */
export default function Popover({ anchor, label, sheet, width = 240, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const [at, setAt] = useState<{ left: number; top: number; maxHeight?: number; transformOrigin?: string }>({ left: -9999, top: 0 });

  useEffect(() => {
    close.current = onClose;
  });

  useLayoutEffect(() => {
    if (sheet) return;
    const place = () => {
      if (!anchor || !ref.current) return;
      const box = anchor.getBoundingClientRect();
      const height = Math.min(ref.current.scrollHeight + 2, 420);
      const under = innerHeight - box.bottom - 12;
      const over = box.top - 12;
      // Stays under its control, scrolling if it must, unless there is hardly room.
      const below = height <= under || under >= 240 || under >= over;
      const room = Math.min(420, below ? under : over);
      const top = below ? box.bottom + 4 : box.top - Math.min(height, room) - 4;
      const left = Math.max(8, Math.min(box.left, innerWidth - width - 8));
      // It grows from the corner nearest its control.
      setAt({ left, top, maxHeight: room, transformOrigin: `${box.left - left}px ${below ? 'top' : 'bottom'}` });
    };
    place();
    const watch = new ResizeObserver(place);
    if (ref.current) watch.observe(ref.current);
    addEventListener('scroll', place, true);
    addEventListener('resize', place);
    return () => {
      watch.disconnect();
      removeEventListener('scroll', place, true);
      removeEventListener('resize', place);
    };
  }, [anchor, sheet, width]);

  // A copy stays for the 100ms it takes to fade back into its control.
  useLayoutEffect(() => {
    const node = ref.current;
    return () => {
      if (!node) return;
      const copy = node.cloneNode(true) as HTMLElement;
      queueMicrotask(() => {
        if (node.isConnected) return;
        copy.removeAttribute('role');
        copy.removeAttribute('aria-label');
        copy.setAttribute('aria-hidden', 'true');
        copy.inert = true;
        copy.querySelectorAll('[role]').forEach((n) => n.removeAttribute('role'));
        document.body.append(copy);
        const scale = reducedMotion() ? 1 : 0.96;
        copy.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale }], { duration: 100, fill: 'forwards' })
          .finished.finally(() => copy.remove());
      });
    };
  }, []);

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!ref.current?.contains(target) && !anchor?.contains(target)) close.current('outside');
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [anchor]);

  return createPortal(
    <>
      {sheet && <div className={styles.shade} />}
      <div
        ref={ref}
        role="dialog"
        aria-label={label}
        className={sheet ? styles.sheet : styles.popover}
        style={sheet ? undefined : { ...at, width }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close.current('escape');
          }
        }}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        {sheet && (
          <div className={styles.sheetHead}>
            <strong>{label}</strong>
            <button type="button" onClick={() => close.current('outside')}>
              Done
            </button>
          </div>
        )}
        {children}
      </div>
    </>,
    document.body,
  );
}
