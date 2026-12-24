// Storage can be blocked, and then even naming it throws. The app works without.

type Kind = 'localStorage' | 'sessionStorage';

export function recall(kind: Kind, key: string): string | null {
  try {
    return window[kind].getItem(key);
  } catch {
    return null;
  }
}

export function remember(kind: Kind, key: string, value: string) {
  try {
    window[kind].setItem(key, value);
  } catch {
    // Nothing is kept, and nothing else depends on it.
  }
}
