import { codecs } from '@/utils/codecs';
import type { CellType } from '@/types/cell';
import type { CellEntry } from './types';
import AvatarCell from './AvatarCell/AvatarCell';
import CheckmarkCell from './CheckmarkCell/CheckmarkCell';
import CurrencyCell from './CurrencyCell/CurrencyCell';
import DateCell from './DateCell/DateCell';
import DateEditor from './DateCell/DateEditor';
import LinkCell from './LinkCell/LinkCell';
import NumberCell from './NumberCell/NumberCell';
import ProgressCell from './ProgressCell/ProgressCell';
import RatingCell from './RatingCell/RatingCell';
import SelectCell from './SelectCell/SelectCell';
import SelectEditor from './SelectCell/SelectEditor';
import TagCell from './TagCell/TagCell';
import TagEditor from './TagCell/TagEditor';
import TextCell from './TextCell/TextCell';
import TextEditor from './TextCell/TextEditor';

/** One entry per cell type: how it looks, edits, reads, checks and filters. */
export const cells: Record<CellType, CellEntry> = {
  text: { View: TextCell, Editor: TextEditor, ...codecs.text },
  link: { View: LinkCell, Editor: TextEditor, ...codecs.link },
  number: { View: NumberCell, Editor: TextEditor, ...codecs.number },
  currency: { View: CurrencyCell, Editor: TextEditor, ...codecs.currency },
  date: { View: DateCell, Editor: DateEditor, ...codecs.date },
  boolean: { View: CheckmarkCell, Editor: null, ...codecs.boolean },
  tags: { View: TagCell, Editor: TagEditor, ...codecs.tags },
  select: { View: SelectCell, Editor: SelectEditor, ...codecs.select },
  avatar: { View: AvatarCell, Editor: SelectEditor, ...codecs.avatar },
  rating: { View: RatingCell, Editor: null, ...codecs.rating },
  progress: { View: ProgressCell, Editor: TextEditor, ...codecs.progress },
};
