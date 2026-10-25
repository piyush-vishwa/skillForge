import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../utils/formatters.js';

// Loads data with `fetcher()` on mount and again whenever `deps` change.
//
//   const { data, loading, error, reload } = useFetch(() => getStats(), []);
//
// - `data` keeps its previous value while a new request is running.
// - `loading` is true during every request. Show a skeleton with
//   `loading && !data`.
// - `error` is a readable message (string) or null.
// - Responses from outdated requests are ignored, so a slow older request can
//   never overwrite newer data.
// - reload({ silent: true }) refetches without switching `loading` on.
export default function useFetch(fetcher, deps = [], { enabled = true, initialData = null } = {}) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const requestId = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async (silent = false) => {
    requestId.current += 1;
    const id = requestId.current;
    const isCurrent = () => mounted.current && id === requestId.current;

    if (!silent) setLoading(true);
    setError(null);

    try {
      const result = await fetcherRef.current();
      if (isCurrent()) setData(result);
      return result;
    } catch (err) {
      if (isCurrent()) setError(getErrorMessage(err));
      return undefined;
    } finally {
      if (isCurrent() && !silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) run();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, run, ...deps]);

  const reload = useCallback((options = {}) => run(options.silent === true), [run]);

  return { data, setData, loading, error, reload };
}