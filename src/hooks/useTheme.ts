import { useEffect, useState } from 'react';
import { useMediaQuery } from './useMediaQuery';

export type Room = 'lightbox' | 'darkroom';

const KEY = 'intellitable.room';

/** Follows the system until the masthead toggle says otherwise. */
export function useTheme() {
  const dark = useMediaQuery('(prefers-color-scheme: dark)');
  const [chosen, setChosen] = useState(() => localStorage.getItem(KEY) as Room | null);
  const room: Room = chosen ?? (dark ? 'darkroom' : 'lightbox');

  useEffect(() => {
    document.documentElement.dataset.room = room;
  }, [room]);

  const toggle = () => {
    const next: Room = room === 'darkroom' ? 'lightbox' : 'darkroom';
    localStorage.setItem(KEY, next);
    // Colors cross-fade for the change of room, and only for it.
    const root = document.documentElement;
    root.classList.add('relight');
    setTimeout(() => root.classList.remove('relight'), 240);
    setChosen(next);
  };

  return { room, toggle };
}
