import { columnByKey, columns } from '@/columns';
import { useTableApi } from '../context';
import list from '../IntelliCell/Cells/List.module.css';
import styles from './ColumnsPanel.module.css';

export default function ColumnsPanel({ onMove }: { onMove: (key: string, by: number) => void }) {
  const { state, dispatch } = useTableApi();
  const shown = state.view.cols;
  const all = [...shown.map((k) => columnByKey.get(k)!), ...columns.filter((c) => !shown.includes(c.key))];

  return (
    <div>
      {all.map((column) => {
        const at = shown.indexOf(column.key);
        const stock = column.key === 'stock';
        return (
          <div key={column.key} className={styles.line}>
            <label className={list.option}>
              <input type="checkbox" checked={at >= 0} disabled={stock}
                onChange={(e) =>
                  dispatch({
                    type: 'view',
                    view: { cols: e.target.checked ? [...shown, column.key] : shown.filter((k) => k !== column.key) },
                  })
                } />
              {column.header}
            </label>
            <button type="button" className={styles.move} aria-label={`Move ${column.header} up`}
              disabled={at < 2} onClick={() => onMove(column.key, -1)}>↑</button>
            <button type="button" className={styles.move} aria-label={`Move ${column.header} down`}
              disabled={at < 1 || at === shown.length - 1} onClick={() => onMove(column.key, 1)}>↓</button>
          </div>
        );
      })}
    </div>
  );
}
