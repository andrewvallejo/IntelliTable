import { useEffect, useState } from 'react';

/** Keeps the last value on screen for `ms` after it goes, so it can leave. */
export function usePresence<T>(value: T | undefined, ms: number) {
  const [kept, setKept] = useState(value);
  if (value !== undefined && value !== kept) setKept(value);

  useEffect(() => {
    if (value !== undefined || kept === undefined) return;
    const timer = setTimeout(() => setKept(undefined), ms);
    return () => clearTimeout(timer);
  }, [value, kept, ms]);

  return { shown: value ?? kept, leaving: value === undefined && kept !== undefined };
}
