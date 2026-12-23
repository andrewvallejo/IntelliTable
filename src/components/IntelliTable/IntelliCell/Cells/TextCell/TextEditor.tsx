import { useEffect, useRef, useState } from 'react';
import { useEditorExit } from '../useEditorExit';
import { readNumber } from '@/utils/codecs';
import type { EditorProps } from '../types';
import styles from '../Cells.module.css';

/** The input for text, links and numbers: same font, padding and alignment. */
export default function TextEditor(props: EditorProps) {
  const { column, film, initial, typed, label } = props;
  const numeric = column.type === 'number' || column.type === 'currency' || column.type === 'progress';
  const [value, setValue] = useState(typed ?? initial);
  const ref = useRef<HTMLInputElement>(null);
  const { commit, onKeyDown } = useEditorExit(props, () => (value === initial ? null : value), ref);

  useEffect(() => {
    ref.current?.focus();
    if (typed === undefined) ref.current?.select();
  }, [typed]);

  const step = (by: number) => {
    const n = readNumber(value || '0');
    const max = column.type === 'progress' ? film.rollTotal : 99;
    if (n !== null) setValue(String(Math.min(max, Math.max(0, Math.round(n) + by))));
  };

  const input = (
    <input
      ref={ref}
      className={`${styles.input} ${column.type === 'number' || column.type === 'currency' ? styles.numeric : ''}`}
      aria-label={label}
      value={value}
      inputMode={numeric ? 'decimal' : column.type === 'link' ? 'url' : 'text'}
      spellCheck={false}
      autoComplete="off"
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => commit()}
      onKeyDown={(e) => {
        if ((column.type === 'number' || column.type === 'progress') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          step(e.key === 'ArrowUp' ? 1 : -1);
        }
        e.stopPropagation();
        onKeyDown(e);
      }}
    />
  );

  return column.type === 'progress' ? (
    <span className={styles.editor}>
      {input}
      <span className={styles.suffix}>of {film.rollTotal}</span>
    </span>
  ) : (
    <span className={styles.editor}>{input}</span>
  );
}
