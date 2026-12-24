import { useEffect, useState } from 'react';
import { useMediaQuery } from './useMediaQuery';
import { recall, remember } from '@/utils/storage';

export type Room = 'lightbox' | 'darkroom';

const KEY = 'intellitable.room';
const pageColor = { lightbox: '#fbfcfd', darkroom: '#120a09' };

/** Follows the system until the masthead toggle says otherwise. */
export function useTheme() {
  const dark = useMediaQuery('(prefers-color-scheme: dark)');
  const [chosen, setChosen] = useState(() => recall('localStorage', KEY) as Room | null);
  const room: Room = chosen ?? (dark ? 'darkroom' : 'lightbox');

  useEffect(() => {
    document.documentElement.dataset.room = room;
    // The phone's bars take the page color of the room.
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pageColor[room]);
  }, [room]);

  const toggle = () => {
    const next: Room = room === 'darkroom' ? 'lightbox' : 'darkroom';
    remember('localStorage', KEY, next);
    // Colors cross-fade for the change of room, and only for it.
    const root = document.documentElement;
    root.classList.add('relight');
    setTimeout(() => root.classList.remove('relight'), 240);
    setChosen(next);
  };

  return { room, toggle };
}
