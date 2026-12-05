import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';

export type ClientPaginationResult<T> = {
  items: T[];
  page: number;
  lastPage: number;
  total: number;
  from: number;
  to: number;
  setPage: Dispatch<SetStateAction<number>>;
  pageSize: number;
};

export function useClientPagination<T>(
  items: T[],
  pageSize: number,
  resetKey?: string | number,
): ClientPaginationResult<T> {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey, items.length]);

  return useMemo(() => {
    const total = items.length;
    const lastPage = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), lastPage);
    const start = (safePage - 1) * pageSize;
    const from = total === 0 ? 0 : start + 1;
    const to = Math.min(start + pageSize, total);

    return {
      items: items.slice(start, start + pageSize),
      page: safePage,
      lastPage,
      total,
      from,
      to,
      setPage,
      pageSize,
    };
  }, [items, page, pageSize]);
}
