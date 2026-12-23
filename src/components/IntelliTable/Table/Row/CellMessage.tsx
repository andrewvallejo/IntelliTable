import { useLayoutEffect, useState } from 'react';
import styles from './Row.module.css';

/** One line of words under a cell, or above it when the tray is in the way. */
export default function CellMessage({ text, anchor }: { text: string; anchor: Element | null }) {
  const [above, setAbove] = useState(false);
  useLayoutEffect(() => {
    if (anchor) setAbove(anchor.getBoundingClientRect().bottom > innerHeight - 110);
  }, [anchor]);
  return <span className={`${styles.message} ${above ? styles.above : ''}`}>{text}</span>;
}
