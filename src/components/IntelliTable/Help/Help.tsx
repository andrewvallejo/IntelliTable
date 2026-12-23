import { useEffect, useRef } from 'react';
import styles from './Help.module.css';

const keys: [string, string][] = [
  ['Arrows, Home, End', 'Move'],
  ['Enter, F2 or just type', 'Edit'],
  ['Tab, Shift Tab', 'Commit and move'],
  ['Esc', 'Close, cancel, clear'],
  ['Space', 'Toggle yes or no'],
  ['0 to 5, Shift ← →', 'Set a rating'],
  ['⌘ Enter', 'Open the row'],
  ['⌘ Backspace', 'Revert the cell'],
  ['⌘ Z', 'Undo a draft change'],
  ['⌘ S', 'Save'],
  ['Hold \\', 'Show saved values'],
  ['/', 'Find a stock'],
  ['↑ from the top row, Enter', 'Column menu'],
  ['Alt ← →', 'Move the column'],
  ['?', 'This map'],
];

export default function Help({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => before?.focus();
  }, []);

  return (
    <div ref={ref} role="dialog" aria-label="Keys" tabIndex={-1} className={styles.help}>
      <div className={styles.head}>
        <strong>Keys</strong>
        <button type="button" onClick={onClose}>Close</button>
      </div>
      <dl>
        {keys.map(([key, does]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{does}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
