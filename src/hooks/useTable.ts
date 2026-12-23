import { useEffect, useReducer } from 'react';
import { films } from '@/assets/films';
import { createState, reducer, type Origin } from '@/utils/state';
import { readSearch, writeSearch } from '@/utils/url';
import { alreadyDrawn } from '@/components/IntelliTable/PencilMark/drawn';
import type { Drafts } from '@/types/table';

const SEEDED = 'intellitable.seeded';
const examples: Drafts = { '02:rolls': '6', '05:onRoll': '36', '10:rating': '4' };

/** Written beside the URL, so a reload can tell our own address from a link. */
const ours = () => history.state as { origin?: Origin; opened?: boolean } | null;

/** Opening a row is one step, so Back closes it. */
export const stepIn = (origin: Origin) => history.pushState({ origin, opened: true }, '');

/** True when the open row has its own step to go back over. */
export const canStepOut = () => ours()?.opened === true;

// The address is read once on load and again on Back. Never right after writing.
function boot() {
  const { view, drafts } = readSearch(location.search, films);
  if (location.search) {
    // Made earlier, so they appear without being drawn again.
    alreadyDrawn(Object.keys(drafts));
    const origin = ours()?.origin ?? (Object.keys(drafts).length ? 'link' : 'own');
    return createState(films, view, drafts, origin);
  }
  if (sessionStorage.getItem(SEEDED)) return createState(films, view, drafts, 'own');
  sessionStorage.setItem(SEEDED, '1');
  return createState(films, view, examples, 'examples');
}

let first: ReturnType<typeof boot> | undefined;

export function useTable() {
  const [state, dispatch] = useReducer(reducer, undefined, () => (first ??= boot()));
  const { view, drafts, origin, films: saved } = state;

  useEffect(() => {
    history.replaceState({ origin, opened: ours()?.opened }, '', location.pathname + writeSearch(view, drafts));
  }, [view, drafts, origin]);

  // Each step's link carries its own old copy of the drafts, so only the open
  // row is taken from it. The drafts on screen stay, and get written back.
  useEffect(() => {
    const step = () =>
      dispatch({ type: 'view', view: { row: readSearch(location.search, saved).view.row } });
    addEventListener('popstate', step);
    return () => removeEventListener('popstate', step);
  }, [saved]);

  return [state, dispatch] as const;
}
