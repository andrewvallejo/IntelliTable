import { useEffect, useState } from 'react';
import PencilMark from './PencilMark';
import { isFresh, settle } from './drawn';
import { usePresence } from '@/hooks/usePresence';
import { reducedMotion } from '@/utils/motion';

interface Props {
  /** The cell this mark belongs to, `row:column`. */
  id: string;
  present: boolean;
  column: number;
  /** Marks are off while the saved values are showing. */
  lifted?: boolean;
}

/** A mark's life: drawn on when you make it, wiped off when the draft goes. */
export default function DraftMark({ id, present, column, lifted }: Props) {
  const { shown, leaving } = usePresence(present || undefined, reducedMotion() ? 0 : 240);
  return shown ? <Life id={id} column={column} lifted={lifted} leaving={leaving} /> : null;
}

function Life({ id, column, lifted, leaving }: Omit<Props, 'present'> & { leaving: boolean }) {
  const [draw, setDraw] = useState(() => isFresh(id));
  useEffect(() => settle(id), [id]);
  const row = id.split(':')[0];
  return <PencilMark row={row} column={column} draw={draw} onDrawn={() => setDraw(false)} lifted={lifted} leaving={leaving} />;
}
