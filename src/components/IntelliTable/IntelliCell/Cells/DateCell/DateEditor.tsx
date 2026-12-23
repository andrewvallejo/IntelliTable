import { useEffect, useRef } from 'react';
import { useEditorExit } from '../useEditorExit';
import type { EditorProps } from '../types';
import styles from '../Cells.module.css';

export default function DateEditor(props: EditorProps) {
  const { initial, label } = props;
  const ref = useRef<HTMLInputElement>(null);
  const start = /^\d{4}-\d{2}-\d{2}$/.test(initial) ? initial : '';
  const last = useRef(start);
  // A half-typed or impossible date reads as '', which is kept and flagged.
  const { commit, onKeyDown } = useEditorExit(
    props,
    () => {
      const input = ref.current;
      const value = input ? input.value : last.current;
      return value === start && !input?.validity.badInput ? null : value;
    },
    ref,
  );

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <span className={styles.editor}>
      <input
        ref={ref}
        type="date"
        className={styles.input}
        aria-label={label}
        defaultValue={start}
        min="2015-01-01"
        max="2040-12-31"
        onChange={(e) => (last.current = e.target.value)}
        onBlur={() => commit()}
        onKeyDown={(e) => {
          e.stopPropagation();
          // Tab walks the month, day and year before leaving the cell.
          if (e.key !== 'Tab') onKeyDown(e);
        }}
      />
    </span>
  );
}
