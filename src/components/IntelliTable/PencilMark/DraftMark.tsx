import { useEffect, useState } from 'react';
import PencilMark, { PencilDash } from './PencilMark';
import { introPlace, isFresh, settle } from './drawn';
import { usePresence } from '@/hooks/usePresence';
import { reducedMotion } from '@/utils/motion';

// Long enough for the last of a staggered wipe.
const useStay = (present: boolean) => usePresence(present || undefined, reducedMotion() ? 0 : 560);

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
  const { shown, leaving } = useStay(present);
  return shown ? <Life id={id} column={column} lifted={lifted} leaving={leaving} /> : null;
}

function Life({ id, column, lifted, leaving }: Omit<Props, 'present'> & { leaving: boolean }) {
  const [draw] = useState(() => isFresh(id) || introPlace(id) !== undefined);
  useEffect(() => settle(id), [id]);
  return (
    <PencilMark id={id} row={id.split(':')[0]} column={column} draw={draw} lifted={lifted} leaving={leaving} />
  );
}

export function DraftDash({ row, present, lifted }: { row: string; present: boolean; lifted?: boolean }) {
  const { shown, leaving } = useStay(present);
  return shown ? <PencilDash row={row} lifted={lifted} leaving={leaving} /> : null;
}
