import { useEffect, useRef } from 'react';
import Field from '../Field/Field';
import { useTableApi } from '../context';
import { columns } from '@/columns';
import type { Film } from '@/types/table';
import styles from './Phone.module.css';

/** One level in: every field of one stock. */
export default function Record({ film, leaving }: { film: Film; leaving: boolean }) {
  const { closeRow } = useTableApi();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    heading.current?.focus({ preventScroll: true });
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);

  return (
    <div className={`${styles.record} ${leaving ? styles.leaving : ''}`} data-record>
      <div className={styles.bar}>
        <button type="button" className={styles.back} onClick={closeRow}>‹ The fridge</button>
      </div>
      <h2 ref={heading} tabIndex={-1} className={styles.heading}>
        <Field film={film} column={columns[0]} heading />
      </h2>
      <div className={styles.fields}>
        {columns.slice(1).map((column) => (
          <Field key={column.key} film={film} column={column} />
        ))}
      </div>
    </div>
  );
}
