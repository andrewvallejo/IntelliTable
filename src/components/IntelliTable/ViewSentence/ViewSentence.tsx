import { Fragment, useState, type ReactNode } from 'react';
import Popover from '../Popover/Popover';
import FilterPanel from '../FilterPanel/FilterPanel';
import ColumnsPanel from '../ColumnsPanel/ColumnsPanel';
import SortPanel from '../SortPanel/SortPanel';
import { useTableApi } from '../context';
import { columnByKey, columns } from '@/columns';
import { filterPhrase, quoted, sortPhrase, visibleRows } from '@/utils/view';
import { writeSearch } from '@/utils/url';
import list from '../IntelliCell/Cells/List.module.css';
import styles from './ViewSentence.module.css';

type Open = { what: 'filter'; key: string } | { what: 'add' | 'sort' | 'columns' };

export default function ViewSentence({ onMoveColumn, search }: {
  onMoveColumn: (key: string, by: number) => void;
  search: ReactNode;
}) {
  const { state, dispatch, phone, say } = useTableApi();
  const { view, films, drafts, order } = state;
  const [open, setOpen] = useState<(Open & { anchor: Element }) | null>(null);
  const [copied, setCopied] = useState('');

  const narrowed = view.filters.length > 0 || view.q.trim() !== '';
  const changed = narrowed || view.sort !== null;
  const held = changed && visibleRows(films, drafts, view).join() !== order.join();

  // The punctuation stays with its phrase, so a line never starts with a comma.
  // On a phone the × would be too small to hit: the sheet removes it instead.
  const phrase = (label: string, what: Open, end: string, remove?: () => void) => (
    <span className={styles.phrase}>
      <button type="button" className={styles.token} aria-haspopup="dialog"
        onClick={(e) => setOpen({ ...what, anchor: e.currentTarget })}>
        {label}
      </button>
      {remove && !phone && (
        <button type="button" className={styles.remove} aria-label={`Remove ${label}`} onClick={remove}>×</button>
      )}
      {end}
    </span>
  );
  const drop = (key: string) =>
    dispatch({ type: 'view', view: { filters: view.filters.filter((f) => f.key !== key) } });

  const count = `${narrowed ? `${order.length} of ` : ''}${films.length} kinds of camera film`;
  const q = view.q.trim();

  const copy = () => {
    // Built from what is on screen: the address bar may still be catching up.
    navigator.clipboard.writeText(location.origin + location.pathname + writeSearch(view, drafts)).then(
      () => {
        setCopied('Link copied');
        say('Link copied');
      },
      () => setCopied('Copy the address bar'),
    );
    setTimeout(() => setCopied(''), 2000);
  };

  const panel = open?.what === 'filter' ? columnByKey.get(open.key) : null;

  return (
    <div className={styles.line}>
      <p className={styles.sentence} data-view>
        {count}
        {q && ` matching ${quoted(q)}`}
        {view.filters.length ? ': ' : changed ? ', ' : ' '}
        {view.filters.map((f) => (
          <Fragment key={f.key}>
            {phrase(filterPhrase(f), { what: 'filter', key: f.key }, ',', () => drop(f.key))}{' '}
          </Fragment>
        ))}
        {/* Sorting is always in the sentence, so every size can change it. */}
        {view.sort ? 'sorted by ' : 'in '}
        {view.sort
          ? phrase(sortPhrase(view.sort), { what: 'sort' }, '.', () => dispatch({ type: 'view', view: { sort: null } }))
          : phrase('shelf order', { what: 'sort' }, '.')}
        {' '}
        {held && (
          <span className={styles.held}>
            Order held ·{' '}
            <button type="button" className={styles.link} onClick={() => dispatch({ type: 'resort' })}>Re-sort</button>
          </span>
        )}{' '}
        <span className={styles.actions}>
          <button type="button" className={styles.link}
            onClick={(e) => setOpen({ what: 'add', anchor: e.currentTarget })}>
            Add filter
          </button>
          {changed && (
            <>
              <span className={styles.dot}> · </span>
              <button type="button" className={styles.link}
                onClick={() => dispatch({ type: 'view', view: { sort: null, filters: [], q: '' } })}>
                Reset view
              </button>
            </>
          )}
          {phone && (
            <button type="button" className={styles.link} onClick={copy}>{copied || 'Copy link'}</button>
          )}
        </span>
      </p>
      <div className={styles.tools}>
        {search}
        {!phone && (
          <>
            <button type="button" className={styles.tool} aria-haspopup="dialog"
              onClick={(e) => setOpen({ what: 'columns', anchor: e.currentTarget })}>
              Columns {view.cols.length} of {columns.length}
            </button>
            <button type="button" className={styles.tool} onClick={copy}>{copied || 'Copy link'}</button>
          </>
        )}
      </div>
      {open && (
        <Popover
          anchor={open.anchor}
          sheet={phone}
          width={open.what === 'columns' ? 248 : open.what === 'sort' ? 400 : 240}
          tall={open.what === 'sort'}
          label={
            open.what === 'columns' ? 'Columns'
              : open.what === 'add' ? 'Add filter'
                : open.what === 'sort' ? 'Sort by' : `Filter ${panel?.header}`
          }
          onClose={() => setOpen(null)}
        >
          {open.what === 'columns' && <ColumnsPanel onMove={onMoveColumn} />}
          {panel && <FilterPanel key={panel.key} column={panel} />}
          {panel && phone && view.filters.some((f) => f.key === panel.key) && (
            <button type="button" className={styles.drop}
              onClick={() => {
                drop(panel.key);
                setOpen(null);
              }}>
              Remove filter
            </button>
          )}
          {open.what === 'add' &&
            columns.map((c, i) => (
              <button key={c.key} type="button" autoFocus={i === 0} className={list.option}
                onClick={() => setOpen({ what: 'filter', key: c.key, anchor: open.anchor })}>
                {c.header}
              </button>
            ))}
          {open.what === 'sort' && (
            <SortPanel
              onPick={(sort) => {
                dispatch({ type: 'view', view: { sort } });
                setOpen(null);
              }}
            />
          )}
        </Popover>
      )}
    </div>
  );
}
