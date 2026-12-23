import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
import type { EditorProps } from './types';
import type { Move } from '../../context';

/**
 * One way out of an editor: Enter, Tab, clicking away or the editor being
 * removed all commit, once. Only Escape throws the keystrokes away.
 */
export function useEditorExit(
  { onCommit, onCancel }: Pick<EditorProps, 'onCommit' | 'onCancel'>,
  read: () => string | null,
  ref: RefObject<HTMLElement | null>,
) {
  const done = useRef(false);
  const latest = useRef({ read, onCommit });
  useEffect(() => {
    latest.current = { read, onCommit };
  });

  const commit = (move?: Move) => {
    if (done.current) return;
    done.current = true;
    latest.current.onCommit(latest.current.read(), move);
  };

  useEffect(() => {
    const node = ref.current;
    return () =>
      queueMicrotask(() => {
        if (node && !node.isConnected && !done.current) {
          done.current = true;
          latest.current.onCommit(latest.current.read());
        }
      });
  }, [ref]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      e.stopPropagation();
      commit('down');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      commit(e.shiftKey ? 'left' : 'right');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      done.current = true;
      onCancel();
    }
  };

  return { commit, onKeyDown };
}
