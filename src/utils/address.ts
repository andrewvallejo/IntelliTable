// The address is written at most once every 250ms, because Safari refuses a
// page that writes it more than 100 times in 10 seconds. The last change always
// gets there, and a refused write is tried again.

interface Write {
  origin: string;
  url: string;
}

const EVERY = 250;
let waiting: Write | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let last = 0;

function put() {
  clearTimeout(timer);
  timer = undefined;
  if (!waiting) return;
  try {
    const opened = (history.state as { opened?: boolean } | null)?.opened;
    history.replaceState({ origin: waiting.origin, opened }, '', waiting.url);
    waiting = null;
    last = Date.now();
  } catch {
    timer = setTimeout(put, 1000);
  }
}

export function writeAddress(origin: string, url: string) {
  waiting = { origin, url };
  if (timer !== undefined) return;
  const wait = last + EVERY - Date.now();
  if (wait <= 0) put();
  else timer = setTimeout(put, wait);
}

/** Writes anything still waiting, before the history moves on or the page goes. */
export const flushAddress = put;

/** Back has moved to another entry: what was waiting belongs to the one left. */
export function dropAddress() {
  clearTimeout(timer);
  timer = undefined;
  waiting = null;
}

addEventListener('pagehide', put);
