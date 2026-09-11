import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * State for a server-paged table (the admin lists).
 *
 *   const { rows, summary, loading, pagination, reload } =
 *     useServerTable(getTransactions, { filters: { q, state } });
 *   <Table dataSource={rows} pagination={pagination} loading={loading} />
 *
 * `fetchPage({ page, size, ...filters })` must resolve with the backend's
 * PageResponse: { items, page, size, total, totalPages, summary? }. Changing a
 * filter (or the page size) goes back to the first page; a slow response for
 * an old page/filter never overwrites a newer one.
 */
export default function useServerTable(fetchPage, { pageSize = 20, filters = {} } = {}) {
  const key = JSON.stringify(filters);
  const [view, setView] = useState({ page: 0, size: pageSize, key });
  const [result, setResult] = useState({ items: [], total: 0, summary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const fetchRef = useRef(fetchPage);
  const seq = useRef(0);

  useEffect(() => { fetchRef.current = fetchPage; }, [fetchPage]);

  // New filters → first page (derived-state reset during render, per React docs).
  if (view.key !== key) setView({ ...view, page: 0, key });

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    try {
      const res = await fetchRef.current({ page: view.page, size: view.size, ...JSON.parse(view.key) });
      if (mine !== seq.current) return;
      setResult({ items: res?.items ?? [], total: res?.total ?? 0, summary: res?.summary ?? null });
      setError(null);
    } catch (e) {
      if (mine === seq.current) setError(e);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [view.page, view.size, view.key]);

  useEffect(() => { load(); }, [load]);

  const pagination = {
    current: view.page + 1,
    pageSize: view.size,
    total: result.total,
    showSizeChanger: true,
    pageSizeOptions: [10, 20, 50, 100],
    showTotal: (total, [from, to]) => `${from}–${to} of ${total.toLocaleString()}`,
    onChange: (p, s) => setView((v) => ({ ...v, page: s !== v.size ? 0 : p - 1, size: s })),
  };

  return { rows: result.items, summary: result.summary, total: result.total, loading, error, pagination, reload: load };
}

/** Count for one status from a paged list's `summary.byStatus` (either shape). */
export function countOf(summary, status) {
  const v = summary?.byStatus?.[status];
  if (v == null) return 0;
  return typeof v === 'number' ? v : (v.count ?? 0);
}

/** Summed amount for one status + currency from `summary.byStatus[status].amounts`. */
export function amountOf(summary, status, currency) {
  return Number(summary?.byStatus?.[status]?.amounts?.[currency] ?? 0);
}
