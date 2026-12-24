import { useState, type ReactNode } from 'react';
import Popover from '../Popover/Popover';
import FilterPanel from '../FilterPanel/FilterPanel';
import ColumnsPanel from '../ColumnsPanel/ColumnsPanel';
import SortPanel from '../SortPanel/SortPanel';
import { useTableApi } from '../context';
import { columnByKey, columns } from '@/columns';
import { filterPhrase, sortPhrase, visibleRows } from '@/utils/view';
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

  const token = (label: string, what: Open) => (
    <button type="button" className={styles.token} aria-haspopup="dialog"
      onClick={(e) => setOpen({ ...what, anchor: e.currentTarget })}>
      {label}
    </button>
  );
  const remove = (label: string, run: () => void) => (
    <button type="button" className={styles.remove} aria-label={`Remove ${label}`} onClick={run}>×</button>
  );

  const parts: ReactNode[] = view.filters.map((f) => (
    <span key={f.key}>
      {token(filterPhrase(f), { what: 'filter', key: f.key })}
      {remove(filterPhrase(f), () => dispatch({ type: 'view', view: { filters: view.filters.filter((x) => x !== f) } }))}
    </span>
  ));
  // Sorting is always in the sentence, so every size can change it.
  parts.push(
    <span key="sort">
      {view.sort ? 'sorted by ' : 'in '}
      {token(view.sort ? sortPhrase(view.sort) : 'shelf order', { what: 'sort' })}
      {view.sort && remove('sorting', () => dispatch({ type: 'view', view: { sort: null } }))}
    </span>,
  );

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
        {q && <> matching “{q}”</>}
        {view.filters.length ? ': ' : changed ? ', ' : ' '}
        {parts.map((part, i) => (
          <span key={i}>
            {i > 0 && ', '}
            {part}
          </span>
        ))}
        .
        {held && (
          <span className={styles.held}>
            {' '}Order held ·{' '}
            <button type="button" className={styles.link} onClick={() => dispatch({ type: 'resort' })}>Re-sort</button>
          </span>
        )}{' '}
        <button type="button" className={styles.link}
          onClick={(e) => setOpen({ what: 'add', anchor: e.currentTarget })}>
          Add filter
        </button>
        {changed && (
          <>
            {' · '}
            <button type="button" className={styles.link}
              onClick={() => dispatch({ type: 'view', view: { sort: null, filters: [], q: '' } })}>
              Reset view
            </button>
          </>
        )}
        {phone && (
          <>
            {' · '}
            <button type="button" className={styles.link} onClick={copy}>{copied || 'Copy link'}</button>
          </>
        )}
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
