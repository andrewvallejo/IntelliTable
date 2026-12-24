import { useEffect, useReducer } from 'react';
import { films } from '@/assets/films';
import { createState, reducer, type Origin } from '@/utils/state';
import { readSearch, writeSearch } from '@/utils/url';
import { alreadyDrawn, introduce } from '@/components/IntelliTable/PencilMark/drawn';
import { dropAddress, flushAddress, writeAddress } from '@/utils/address';
import { recall, remember } from '@/utils/storage';
import type { Drafts } from '@/types/table';

const SEEDED = 'intellitable.seeded';
const examples: Drafts = { '02:rolls': '6', '05:onRoll': '36', '10:rating': '4' };

/** Written beside the URL, so a reload can tell our own address from a link. */
const ours = () => history.state as { origin?: Origin; opened?: boolean } | null;

/** Opening a row is one step, so Back closes it. */
export function stepIn(origin: Origin) {
  // The entry being left has to say what is on screen now.
  flushAddress();
  try {
    history.pushState({ origin, opened: true }, '');
  } catch {
    // Refused: the row still opens, and its close button doesn't go back.
  }
}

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
  if (recall('sessionStorage', SEEDED)) return createState(films, view, drafts, 'own');
  remember('sessionStorage', SEEDED, '1');
  introduce(Object.keys(examples));
  return createState(films, view, examples, 'examples');
}

let first: ReturnType<typeof boot> | undefined;

export function useTable() {
  const [state, dispatch] = useReducer(reducer, undefined, () => (first ??= boot()));
  const { view, drafts, origin, films: saved } = state;

  useEffect(() => {
    writeAddress(origin, location.pathname + writeSearch(view, drafts));
  }, [view, drafts, origin]);

  // Each step's link carries its own old copy of the drafts, so only the open
  // row is taken from it. The drafts on screen stay, and get written back.
  useEffect(() => {
    const step = () => {
      dropAddress();
      dispatch({ type: 'view', view: { row: readSearch(location.search, saved).view.row } });
    };
    addEventListener('popstate', step);
    return () => removeEventListener('popstate', step);
  }, [saved]);

  return [state, dispatch] as const;
}
