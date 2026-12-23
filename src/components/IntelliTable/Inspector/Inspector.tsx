import { useEffect, useRef } from 'react';
import Field from '../Field/Field';
import { ErrorFlag } from '../IntelliCell/IntelliCell';
import { useTableApi } from '../context';
import { columnByKey, columns } from '@/columns';
import { splitKey } from '@/utils/drafts';
import { draftState } from '@/utils/draftState';
import type { Film } from '@/types/table';
import styles from './Inspector.module.css';

export default function Inspector({ film }: { film: Film }) {
  const { state, dispatch, closeRow } = useTableApi();
  const heading = useRef<HTMLHeadingElement>(null);
  const mine = Object.keys(state.drafts).filter((k) => splitKey(k).row === film.id);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [film.id]);

  return (
    <aside className={styles.inspector} data-inspector aria-labelledby="inspector-heading">
      <div className={styles.head}>
        <span className={styles.frame}>Frame {film.id}</span>
        <button type="button" className={styles.close} onClick={closeRow} aria-label="Close">×</button>
      </div>
      <h2 id="inspector-heading" ref={heading} tabIndex={-1} className={styles.heading}>
        <Field film={film} column={columns[0]} heading />
      </h2>
      {columns.slice(1).map((column) => (
        <Field key={column.key} film={film} column={column} />
      ))}
      <h3 className={styles.sub}>{mine.length ? 'Unsaved in this row' : 'Nothing unsaved in this row'}</h3>
      <ul className={styles.drafts}>
        {mine.map((key) => {
          const col = splitKey(key).col;
          const { problem } = draftState(state, film, col);
          return (
            <li key={key}>
              <span>
                {columnByKey.get(col)!.header}
                {problem && (
                  <span className={styles.problem}>
                    <ErrorFlag message={problem} /> {problem}
                  </span>
                )}
              </span>
              <button type="button" onClick={() => dispatch({ type: 'revert', key })}>Revert</button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
