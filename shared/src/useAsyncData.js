import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * One read held in component state — the non-paged sibling of useServerTable.
 *
 *   const { data: rates, loading, reload } =
 *     useAsyncData(getFxRates, { initial: [], onError: () => message.error('…') });
 *
 * Why not a loader function and a bare effect: a loader that flips `loading` on
 * the way in sets state synchronously while the mount effect is still running,
 * which cascades a second render before the fetch has even started. Here the
 * initial load needs no flip (`loading` starts true) and every setState lands in
 * a promise callback. A slow response for a superseded call never overwrites a
 * newer one, and `reload()` — a Refresh button, or a reload after a save — shows
 * the spinner again.
 *
 * `fetcher` must be stable (module-level, or wrapped in useCallback) if you pass
 * one that closes over props; it is re-read on every render, so a changing
 * identity does not re-fetch on its own.
 */
export default function useAsyncData(fetcher, { initial = null, onError } = {}) {
  const [state, setState] = useState({ data: initial, loading: true, error: null });
  const fetchRef = useRef(fetcher);
  const errorRef = useRef(onError);
  const seq = useRef(0);

  useEffect(() => { fetchRef.current = fetcher; errorRef.current = onError; });

  const run = useCallback((showSpinner) => {
    const mine = ++seq.current;
    if (showSpinner) setState((s) => ({ ...s, loading: true }));
    return Promise.resolve()
      .then(() => fetchRef.current())
      .then(
        (data) => { if (mine === seq.current) setState({ data, loading: false, error: null }); },
        (error) => {
          if (mine !== seq.current) return;
          setState((s) => ({ data: s.data, loading: false, error }));
          errorRef.current?.(error);
        },
      );
  }, []);

  useEffect(() => { run(false); }, [run]);

  const reload = useCallback(() => run(true), [run]);

  /** Patch the loaded value in place (optimistic edits), without a round trip. */
  const setData = useCallback((next) => {
    setState((s) => ({ ...s, data: typeof next === 'function' ? next(s.data) : next }));
  }, []);

  return { data: state.data, loading: state.loading, error: state.error, reload, setData };
}

/** The same read, normalised to an array — the shape most list endpoints want. */
export function useAsyncList(fetcher, options) {
  const res = useAsyncData(fetcher, { initial: [], ...options });
  return { ...res, data: Array.isArray(res.data) ? res.data : [] };
}
