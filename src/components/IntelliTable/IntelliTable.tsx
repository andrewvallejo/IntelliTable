import type { View } from '@/types/table';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Masthead from './Masthead/Masthead';
import ViewSentence from './ViewSentence/ViewSentence';
import Table from './Table/Table';
import Tray from './Tray/Tray';
import Inspector from './Inspector/Inspector';
import PhoneList from './Phone/PhoneList';
import Record from './Phone/Record';
import Help from './Help/Help';
import { TableContext, type Editing, type Move, type Selected, type TableApi } from './context';
import { canStepOut, stepIn, useTable } from '@/hooks/useTable';
import { usePresence } from '@/hooks/usePresence';
import { forgetExcept } from './PencilMark/drawn';
import { reducedMotion } from '@/utils/motion';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { columnByKey } from '@/columns';
import { cellKey, problemWith, withDraft } from '@/utils/drafts';
import styles from './IntelliTable.module.css';

const shelf = 'A shared darkroom keeps its film in the fridge.';
const demo = 'Demo: saves are pretend and last until you reload.';

const typing = (node: EventTarget | null) =>
  node instanceof HTMLElement && node.matches('input:not([type=checkbox]), textarea');

export default function IntelliTable() {
  const [state, dispatch] = useTable();
  const phone = useMediaQuery('(max-width: 768px)');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [held, setHeld] = useState(false);
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState<TableApi['notice']>(null);
  const [live, setLive] = useState('');
  const wantFocus = useRef(false);
  const cameFrom = useRef<Selected | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const leaving = useRef(false);
  const wasOpen = useRef(state.view.row);
  const compared = useRef(false);
  const noticeTimer = useRef(0);
  const heldKey = useRef<string | null>(null);

  const byId = useMemo(() => new Map(state.films.map((f) => [f.id, f])), [state.films]);
  const rows = state.order.map((id) => byId.get(id)!);
  const columns = state.view.cols.map((k) => columnByKey.get(k)!);
  const open = state.view.row ? byId.get(state.view.row) : undefined;
  const comparing = held && Object.keys(state.drafts).length > 0;

  const say = useCallback((text: string, key?: string) => {
    setLive(text);
    if (!key) return;
    setNotice({ key, text });
    clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3000);
  }, []);

  const select = (next: Selected | null, focus = false) => {
    wantFocus.current = focus;
    setSelected(next && { ...next });
    setNotice(null);
  };

  useEffect(() => {
    if (!wantFocus.current || !selected) return;
    wantFocus.current = false;
    const query = selected.row
      ? `[data-cell="${cellKey(selected.row, selected.col)}"]`
      : `[data-col="${selected.col}"]`;
    const node = document.querySelector<HTMLElement>(query);
    node?.focus({ preventScroll: true });
    node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selected]);

  const commit = (row: string, col: string, input: string) => {
    const film = byId.get(row)!;
    dispatch({ type: 'commit', row, col, input });
    const draft = withDraft(state.drafts, film, col, input)[cellKey(row, col)];
    const problem = draft === undefined ? null : problemWith(film, col, draft);
    if (problem) say(problem);
  };

  const moveFrom = (row: string, col: string, move: Move) => {
    const y = state.order.indexOf(row);
    const x = state.view.cols.indexOf(col);
    select(
      {
        row: move === 'down' ? (state.order[y + 1] ?? row) : row,
        col: move === 'down' ? col : (state.view.cols[x + (move === 'right' ? 1 : -1)] ?? col),
      },
      true,
    );
  };

  const openRow = (row: string) => {
    cameFrom.current = { row, col: selected?.row === row ? selected.col : 'stock' };
    if (!state.view.row) stepIn(state.origin);
    dispatch({ type: 'view', view: { row } });
  };
  // Its own button takes the same step as Back, so Back is never needed twice.
  const closeRow = () => {
    if (leaving.current) return;
    setEditing(null);
    if (!canStepOut()) return dispatch({ type: 'view', view: { row: null } });
    leaving.current = true;
    history.back();
  };

  // However the row closed, focus goes back to the cell it came from.
  useEffect(() => {
    const before = wasOpen.current;
    wasOpen.current = state.view.row;
    leaving.current = false;
    if (state.view.row || !before) return;
    setEditing(null);
    if (phone) return;
    wantFocus.current = true;
    setSelected({ ...(cameFrom.current ?? { row: before, col: 'stock' }) });
  }, [state.view.row, phone]);

  useEffect(() => forgetExcept(state.drafts), [state.drafts]);

  // Lets the two layers cross-fade, only while they are changing places.
  useEffect(() => {
    if (!comparing && !compared.current) return;
    compared.current = comparing;
    const root = document.documentElement;
    root.dataset.compare = comparing ? 'on' : 'off';
    const timer = setTimeout(() => delete root.dataset.compare, 150);
    return () => clearTimeout(timer);
  }, [comparing]);

  const record = usePresence(phone ? open : undefined, reducedMotion() ? 100 : 280);

  const moveColumn = (key: string, by: number) => {
    const cols = [...state.view.cols];
    const at = cols.indexOf(key);
    const to = at + by;
    if (at < 1 || to < 1 || to >= cols.length) return;
    [cols[at], cols[to]] = [cols[to], cols[at]];
    dispatch({ type: 'view', view: { cols } });
    say(`${columnByKey.get(key)!.header}, column ${to + 1} of ${cols.length}`);
  };

  // Saving is pretend: a short wait, then the valid drafts become the print.
  useEffect(() => {
    if (!state.saving) return;
    const timer = setTimeout(() => dispatch({ type: 'saved' }), 600);
    return () => clearTimeout(timer);
  }, [state.saving, dispatch]);

  useEffect(() => {
    if (state.note) setLive(state.note);
  }, [state.note]);

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  const escape = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      const inInput = typing(e.target);
      const stop = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      // Leaving the field commits it before the command runs.
      const settle = () => inInput && (e.target as HTMLElement).blur();
      if (mod && e.key.toLowerCase() === 's') {
        stop();
        settle();
        // Let the commit land first.
        return void setTimeout(() => dispatch({ type: 'saving' }));
      }
      if (mod && e.key === 'Enter' && selected?.row) {
        stop();
        settle();
        return openRow(selected.row);
      }
      if (inInput) return;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        stop();
        return dispatch({ type: 'undo' });
      }
      if (mod || e.altKey) return;
      if (e.key === '\\') {
        stop();
        heldKey.current = e.code;
        setHeld(true);
      } else if (e.key === '/') {
        stop();
        search.current?.focus();
      } else if (e.key === '?') {
        stop();
        setHelp((h) => !h);
      }
    };
    escape.current = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (help) setHelp(false);
      else if (state.view.row) closeRow();
    };
  });
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e);
    const esc = (e: KeyboardEvent) => escape.current(e);
    // By position, because with Shift down the same key is a "|".
    const up = (e: KeyboardEvent) => e.code === heldKey.current && setHeld(false);
    const away = () => setHeld(false);
    addEventListener('keydown', down, true);
    addEventListener('keydown', esc);
    addEventListener('keyup', up);
    addEventListener('blur', away);
    return () => {
      removeEventListener('keydown', down, true);
      removeEventListener('keydown', esc);
      removeEventListener('keyup', up);
      removeEventListener('blur', away);
    };
  }, []);

  // How much of the window the phone keyboard covers.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const measure = () =>
      document.documentElement.style.setProperty(
        '--keyboard',
        `${Math.max(0, innerHeight - view.height - view.offsetTop)}px`,
      );
    view.addEventListener('resize', measure);
    view.addEventListener('scroll', measure);
    return () => {
      view.removeEventListener('resize', measure);
      view.removeEventListener('scroll', measure);
    };
  }, []);

  const goTo = (row: string, col: string) => {
    if (phone) return openRow(row);
    const view: Partial<View> = {};
    if (!state.view.cols.includes(col)) view.cols = [...state.view.cols, col];
    if (!state.order.includes(row)) Object.assign(view, { filters: [], q: '' });
    if (view.cols || view.filters) dispatch({ type: 'view', view });
    select({ row, col }, true);
  };

  const api: TableApi = {
    state, dispatch, phone, comparing, editing, setEditing, selected, select,
    commit, moveFrom, openRow, closeRow, goTo, notice, say,
  };

  const exampleDrafts = state.origin === 'examples' && Object.keys(state.drafts).length > 0;

  return (
    <TableContext.Provider value={api}>
      <Masthead onHelp={phone ? undefined : () => setHelp(!help)} />
      <div className={`${styles.layout} ${open && !phone ? styles.inspecting : ''}`}>
        <main className={styles.main}>
          <h1 className={styles.title}>The fridge</h1>
          <ViewSentence
            onMoveColumn={moveColumn}
            search={
              <input ref={search} type="search" className={styles.find} placeholder="Find a stock"
                aria-label="Find a stock" value={state.view.q}
                onChange={(e) => dispatch({ type: 'view', view: { q: e.target.value } })} />
            }
          />
          {(!phone || exampleDrafts) && (
            <p className={styles.demo}>
              {!phone && `${shelf} `}
              {exampleDrafts && (
                <>
                  Three example edits are penciled in{phone ? '.' : ' to show the draft layer.'} Hold{' '}
                  {phone ? 'Compare' : <kbd>\</kbd>} to lift them, or{' '}
                  <button type="button" onClick={() => dispatch({ type: 'discard' })}>wipe them off</button>.{' '}
                </>
              )}
              {!phone && demo}
            </p>
          )}
          <div className={styles.rows}>
            {phone ? (
              <>
                <PhoneList rows={rows} />
                <p className={styles.after}>{shelf} {demo}</p>
              </>
            ) : (
              <Table rows={rows} columns={columns} onMoveColumn={moveColumn} />
            )}
          </div>
        </main>
        {open && !phone && <Inspector film={open} />}
      </div>
      {record.shown && <Record key={record.shown.id} film={record.shown} leaving={record.leaving} />}
      <Tray
        shownRows={new Set(state.order)}
        onSave={() => dispatch({ type: 'saving' })}
        onHold={(next) => setHeld((h) => (next === 'toggle' ? !h : next))}
      />
      {help && <Help onClose={() => setHelp(false)} />}
      <div className="sr-only" aria-live="polite" data-live>{live}</div>
    </TableContext.Provider>
  );
}
