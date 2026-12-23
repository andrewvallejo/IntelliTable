import { useEffect, useRef, useState } from 'react';
import Popover from '../../../Popover/Popover';
import { films } from '@/assets/films';
import { splitTags } from '@/utils/codecs';
import { useEditorExit } from '../useEditorExit';
import TagCell from './TagCell';
import type { EditorProps } from '../types';
import list from '../List.module.css';

const shelfTags = [...new Set(films.flatMap((f) => f.goodFor))].sort();

/** A checklist. Type to filter, Enter to add a new tag. */
export default function TagEditor(props: EditorProps) {
  const { initial, typed, label, anchor } = props;
  const [chosen, setChosen] = useState(() => splitTags(initial));
  const [query, setQuery] = useState(typed ?? '');
  const [at, setAt] = useState(0);
  const ref = useRef<HTMLInputElement>(null);

  const clean = (tag: string) => tag.replace(/~/g, '-').trim();
  const all = [...new Set([...shelfTags, ...splitTags(initial), ...chosen])];
  const shown = all.filter((t) => t.toLowerCase().includes(query.trim().toLowerCase()));
  const isNew = clean(query) !== '' && !all.some((t) => t.toLowerCase() === clean(query).toLowerCase());

  // Anything still in the box when the sheet closes is a tag too.
  const { commit, onKeyDown } = useEditorExit(
    props,
    () => {
      const pending = clean(query);
      const known = all.find((t) => t.toLowerCase() === pending.toLowerCase()) ?? pending;
      const next = [...new Set(pending ? [...chosen, known] : chosen)].join('~');
      return next === initial ? null : next;
    },
    ref,
  );

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  const toggle = (tag: string) => {
    setChosen((c) => (c.includes(tag) ? c.filter((t) => t !== tag) : [...c, tag]));
    setQuery('');
    setAt(0);
  };

  return (
    <>
      <TagCell {...props} text={chosen.join('~')} valid />
      <Popover anchor={anchor} label={label} sheet={anchor === null}
        onClose={(why) => (why === 'escape' ? props.onCancel() : commit())}>
        <input
          ref={ref}
          className={list.filter}
          aria-label="Filter or add a tag"
          placeholder="Type a tag"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setAt((i) => Math.max(0, Math.min(shown.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))));
            } else if (e.key === 'Enter' && query.trim()) {
              e.preventDefault();
              toggle(isNew ? clean(query) : shown[at]);
            } else if (e.key === ' ' && !query) {
              e.preventDefault();
              toggle(shown[at]);
            } else onKeyDown(e);
          }}
        />
        <div role="listbox" aria-label="Tags" aria-multiselectable="true">
          {shown.map((tag, i) => (
            <button key={tag} type="button" role="option" aria-selected={chosen.includes(tag)}
              className={i === at ? list.activeOption : list.option}
              onMouseDown={(e) => e.preventDefault()} onClick={() => toggle(tag)}>
              <span className={list.check}>{chosen.includes(tag) ? '✓' : ''}</span>
              {tag}
            </button>
          ))}
        </div>
        {isNew && <p className={list.hint}>Enter adds “{clean(query)}”</p>}
      </Popover>
    </>
  );
}
