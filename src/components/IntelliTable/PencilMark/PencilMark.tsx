import { useEffect, useRef, useState } from 'react';
import { introDone, introPlace, wipe } from './drawn';
import styles from './PencilMark.module.css';

/** Four filled strokes: heavy where the pencil lands, lighter as it leaves. */
const strokes = [
  'M1 4.05C2.2 3.85 4.2 3.1 8 2.86C11.8 2.61 18.3 2.59 24 2.58C29.7 2.56 36 2.7 42 2.74C48 2.78 54 2.79 60 2.79C66 2.79 72.7 2.71 78 2.73C83.3 2.75 88.5 2.7 92 2.92C95.5 3.14 97.8 3.86 99 4.05L99 5.05C97.8 5.23 95.5 6.05 92 6.15C88.5 6.25 83.3 5.66 78 5.65C72.7 5.63 66 5.93 60 6.04C54 6.16 48 6.22 42 6.34C36 6.46 29.7 6.6 24 6.76C18.3 6.91 11.8 7.35 8 7.28C4.2 7.21 2.2 6.48 1 6.32Z',
  'M1 3.83C2.2 3.7 4.2 3.13 8 3.03C11.8 2.94 18.3 3.14 24 3.26C29.7 3.37 36 3.62 42 3.73C48 3.84 54 3.89 60 3.92C66 3.95 72.7 3.88 78 3.9C83.3 3.92 88.5 3.88 92 4.03C95.5 4.19 97.8 4.71 99 4.85L99 5.9C97.8 6.08 95.5 6.8 92 7C88.5 7.2 83.3 6.98 78 7.09C72.7 7.2 66 7.58 60 7.65C54 7.72 48 7.55 42 7.5C36 7.44 29.7 7.34 24 7.33C18.3 7.32 11.8 7.66 8 7.44C4.2 7.22 2.2 6.25 1 6.02Z',
  'M1 3.41C2.2 3.19 4.2 2.3 8 2.11C11.8 1.91 18.3 2.16 24 2.22C29.7 2.28 36 2.37 42 2.48C48 2.59 54 2.69 60 2.89C66 3.09 72.7 3.49 78 3.68C83.3 3.87 88.5 3.84 92 4.04C95.5 4.25 97.8 4.77 99 4.91L99 5.77C97.8 5.94 95.5 6.64 92 6.78C88.5 6.92 83.3 6.68 78 6.62C72.7 6.56 66 6.45 60 6.41C54 6.37 48 6.4 42 6.37C36 6.34 29.7 6.25 24 6.25C18.3 6.25 11.8 6.48 8 6.36C4.2 6.24 2.2 5.67 1 5.53Z',
  'M1 3.97C2.2 3.84 4.2 3.26 8 3.21C11.8 3.16 18.3 3.5 24 3.67C29.7 3.85 36 4.23 42 4.26C48 4.3 54 3.95 60 3.88C66 3.82 72.7 3.88 78 3.88C83.3 3.88 88.5 3.76 92 3.85C95.5 3.94 97.8 4.33 99 4.43L99 5.5C97.8 5.67 95.5 6.21 92 6.54C88.5 6.87 83.3 7.36 78 7.48C72.7 7.61 66 7.25 60 7.28C54 7.32 48 7.64 42 7.69C36 7.75 29.7 7.71 24 7.62C18.3 7.54 11.8 7.43 8 7.17C4.2 6.91 2.2 6.25 1 6.07Z',
];
const tilts = [-1, -0.4, 0.5, 1.1];
const dash =
  'M1.9 9.3C4.6 7.2 7.6 4.6 10.2 2.2C11.1 1.5 12.6 2.6 11.8 3.6C9.4 6.2 6.6 9 4.1 11.4C2.9 12.4 .9 10.4 1.9 9.3Z';

/** Slides the wax grain along, so no two marks share a pattern. */
const grain = (seed: number) => ({ maskPosition: `-${(seed * 37) % 150}px 0` });

let fontsIn = false;

/**
 * How a new stroke arrives. One made by hand draws at once. An example waits
 * for the type to be there, then for its turn.
 */
function useArrival(id: string | undefined, fresh: boolean | undefined, lead: number) {
  const [place] = useState(() => (id === undefined ? undefined : introPlace(id)));
  const [on, setOn] = useState(fresh);
  const [ready, setReady] = useState(fontsIn);

  useEffect(() => {
    if (place === undefined || ready) return;
    document.fonts.ready.then(() => {
      fontsIn = true;
      setReady(true);
    });
  }, [place, ready]);

  const intro = place !== undefined && on;
  return {
    className: !on ? '' : !intro ? styles.draw : ready ? styles.intro : styles.unseen,
    style: intro && ready ? { animationDelay: `${600 + place * 140 - lead}ms` } : undefined,
    onAnimationEnd: () => {
      setOn(false);
      if (id !== undefined && intro) introDone(id);
    },
  };
}

/** Wipes a stroke away, left to right, when its draft has gone. */
function useWipe(leaving: boolean | undefined) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!leaving || !node) return;
    wipe(node);
    return () => node.getAnimations().forEach((a) => a.cancel());
  }, [leaving]);
  return ref;
}

/** One grease-pencil stroke. The same seed always draws the same stroke. */
export default function PencilMark({ row, column, id, onStrip, draw, lifted, leaving }: {
  row: string;
  column: number;
  /** The cell it marks, when it can be one of the examples. */
  id?: string;
  onStrip?: boolean;
  /** Draw it on from the left. */
  draw?: boolean;
  lifted?: boolean;
  leaving?: boolean;
}) {
  const seed = Number(row) * 7 + column * 3;
  const variant = seed % 4;
  const arrival = useArrival(id, draw, 0);
  const ref = useWipe(leaving);
  return (
    <svg
      ref={ref}
      className={[onStrip ? styles.strip : styles.mark, arrival.className, lifted ? styles.lifted : ''].join(' ')}
      data-mark
      data-variant={'abcd'[variant]}
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      style={{ rotate: `${tilts[Math.floor(seed / 4) % 4]}deg`, ...arrival.style, ...grain(seed) }}
      onAnimationEnd={arrival.onAnimationEnd}
      aria-hidden="true"
    >
      <path d={strokes[variant]} />
    </svg>
  );
}

/** The slanted dash beside the frame number of a row with drafts. */
export function PencilDash({ row, lifted, leaving }: { row: string; lifted?: boolean; leaving?: boolean }) {
  // An example's dash comes just before its mark.
  const arrival = useArrival(row, introPlace(row) !== undefined, 80);
  const ref = useWipe(leaving);
  return (
    <svg
      ref={ref}
      className={[styles.dash, arrival.className, lifted ? styles.lifted : ''].join(' ')}
      data-dash
      viewBox="0 0 14 14"
      style={{ ...arrival.style, ...grain(Number(row)) }}
      onAnimationEnd={arrival.onAnimationEnd}
      aria-hidden="true"
    >
      <path d={dash} />
    </svg>
  );
}
