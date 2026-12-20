import { useCallback, useEffect, useState } from 'react';

// Shared fetch-on-mount state for the data screens: load once, expose
// { data, setData, loading, error, retry }. Pass a STABLE fetch function
// (module-level, or memoised) — a new function identity triggers a refetch,
// as does retry(). setData lets a screen apply optimistic local updates
// (e.g. marking a payroll row Paid) without a round-trip.
export default function useLoad(fetchFn, initial = null) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0); // bumped by retry() to refetch
  const retry = useCallback(() => { setLoading(true); setError(''); setTick((t) => t + 1); }, []);

  useEffect(() => {
    let cancelled = false;
    fetchFn()
      .then((d) => { if (!cancelled) { setData(d); setLoading(false); } })
      .catch((e) => {
        if (cancelled) return;
        console.error('useLoad fetch failed', e);
        setError(e.message || 'Request failed.');
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [fetchFn, tick]);

  return { data, setData, loading, error, retry };
}
