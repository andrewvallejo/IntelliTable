import { useEffect, useRef, useState } from 'react';
import Popover from '../../../Popover/Popover';
import { useEditorExit } from '../useEditorExit';
import SelectCell from './SelectCell';
import Glyph from './Glyph';
import type { EditorProps } from '../types';
import list from '../List.module.css';

/** A listbox from the cell, for selects and people: arrows and type-ahead. */
export default function SelectEditor(props: EditorProps) {
  const { column, initial, typed, label, anchor } = props;
  const options = column.options ?? [];
  const startsWith = (s: string) => options.findIndex((o) => o.label.toLowerCase().startsWith(s.toLowerCase()));
  const first = typed ? startsWith(typed) : options.findIndex((o) => o.id === initial);
  const [at, setAt] = useState(Math.max(0, first));
  const search = useRef({ text: typed ?? '', when: 0 });
  const picked = useRef<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Clicking away leaves the value as it was: nothing was chosen or typed.
  const { commit, onKeyDown } = useEditorExit(props, () => (picked.current === initial ? null : picked.current), ref);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <SelectCell {...props} text={initial} valid />
      <Popover anchor={anchor} label={label} sheet={anchor === null} width={200}
        onClose={(why) => (why === 'escape' ? props.onCancel() : commit())}>
        <div ref={ref} role="listbox" aria-label={column.header} tabIndex={0} className={list.box}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setAt((i) => Math.max(0, Math.min(options.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))));
              return;
            }
            if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) {
              const now = e.timeStamp;
              const s = search.current;
              search.current = { text: now - s.when < 700 ? s.text + e.key : e.key, when: now };
              const hit = startsWith(search.current.text);
              if (hit >= 0) setAt(hit);
              return;
            }
            if (e.key === 'Enter' || e.key === 'Tab' || e.key === ' ') picked.current = options[at].id;
            onKeyDown(e.key === ' ' ? { ...e, key: 'Enter', preventDefault: () => e.preventDefault(), stopPropagation: () => {} } : e);
          }}>
          {options.map((o, i) => (
            <button key={o.id} type="button" role="option" tabIndex={-1} aria-selected={o.id === initial}
              className={i === at ? list.activeOption : list.option}
              onClick={() => {
                picked.current = o.id;
                commit();
              }}>
              <span className={list.check}>{o.id === initial ? '✓' : ''}</span>
              {o.glyph && <Glyph shape={o.glyph} />}
              {o.label}
            </button>
          ))}
        </div>
      </Popover>
    </>
  );
}
