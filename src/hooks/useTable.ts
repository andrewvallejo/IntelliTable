import { useEffect, useReducer } from 'react';
import { films } from '@/assets/films';
import { createState, reducer, type Origin } from '@/utils/state';
import { readSearch, writeSearch } from '@/utils/url';
import type { Drafts } from '@/types/table';

const SEEDED = 'intellitable.seeded';
const examples: Drafts = { '02:rolls': '6', '05:onRoll': '36', '10:rating': '4' };

/** Written beside the URL, so a reload can tell our own address from a link. */
const ours = () => (history.state as { origin?: Origin } | null)?.origin;

// The address is read once on load and again on Back. Never right after writing.
function boot() {
  const { view, drafts } = readSearch(location.search, films);
  if (location.search) {
    const origin = ours() ?? (Object.keys(drafts).length ? 'link' : 'own');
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
    history.replaceState({ origin }, '', location.pathname + writeSearch(view, drafts));
  }, [view, drafts, origin]);

  useEffect(() => {
    const load = () => {
      const next = readSearch(location.search, saved);
      dispatch({ type: 'load', ...next, origin: ours() ?? (Object.keys(next.drafts).length ? 'link' : 'own') });
    };
    addEventListener('popstate', load);
    return () => removeEventListener('popstate', load);
  }, [saved]);

  return [state, dispatch] as const;
}
