import type { ReactElement } from 'react';
import type { ColumnMeta } from '@/types/column';
import type { Film } from '@/types/table';
import type { Codec } from '@/utils/codecs';
import type { Move, Surface } from '../../context';

export interface ViewProps {
  /** Canonical text of the value on show, or what was typed if unreadable. */
  text: string;
  valid: boolean;
  column: ColumnMeta;
  film: Film;
  surface: Surface;
  /** Present where the value can be set in place (boolean and rating). */
  onSet?: (text: string) => void;
}

export interface EditorProps {
  column: ColumnMeta;
  film: Film;
  surface: Surface;
  initial: string;
  /** The keystroke that started the edit. */
  typed?: string;
  label: string;
  anchor: Element | null;
  /** null means nothing was changed. */
  onCommit: (input: string | null, move?: Move) => void;
  onCancel: () => void;
}

export interface CellEntry extends Codec {
  View: (props: ViewProps) => ReactElement;
  /** Boolean and rating are set in place and have no editor. */
  Editor: ((props: EditorProps) => ReactElement) | null;
}
