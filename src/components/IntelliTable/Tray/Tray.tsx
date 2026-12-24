import { useEffect } from 'react';
import TrayBox from './TrayBox';
import { useTableApi } from '../context';

// How long a message and its Undo stay once there is nothing left to save.
const HOLD = 8000;

interface Props {
  shownRows: ReadonlySet<string>;
  onSave: () => void;
  onHold: (held: boolean | 'toggle') => void;
}

/** No unsaved changes and nothing to say: no tray. */
export default function Tray(props: Props) {
  const { state, dispatch } = useTableApi();
  const { drafts, saving, note, discarded } = state;
  const empty = Object.keys(drafts).length === 0;

  useEffect(() => {
    if (!empty || (!note && !discarded)) return;
    const timer = setTimeout(() => dispatch({ type: 'forget' }), HOLD);
    return () => clearTimeout(timer);
  }, [empty, note, discarded, dispatch]);

  const visible = !empty || saving !== null || note !== '';

  return visible ? <TrayBox {...props} /> : null;
}
