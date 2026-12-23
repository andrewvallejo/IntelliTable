import { nextSort } from '@/utils/view';
import type { Sort } from '@/types/table';

/** Sorting by one column: ascending, descending, then back to shelf order. */
export function useSort(sort: Sort | null, setSort: (sort: Sort | null) => void) {
  return { sort, setSort, toggleSort: (key: string) => setSort(nextSort(sort, key)) };
}
