import { useCallback, useEffect, useState } from 'react';

/**
 * Data-fetching hook with loading / error / success states.
 *
 * - Pass a stable `load` function (module-level or useCallback): a new function means a new request.
 * - Stale responses are ignored: the effect cleanup aborts the request and marks it cancelled,
 *   and a stored result is only shown if it belongs to the current `load` and attempt.
 * - `retry()` reloads and shows the loading state; `refresh()` reloads in the background and keeps
 *   the current data on screen (useful after a mutation, to avoid a loading flicker).
 */
export default function useApiResource(load) {
  const [request, setRequest] = useState({ attempt: 0, silent: false });
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const attempt = request.attempt;
    // Strict Mode may clean up the first effect before a request needs to start.
    queueMicrotask(async () => {
      if (cancelled) return;
      try {
        const data = await load({ signal: controller.signal });
        if (!cancelled) setResult({ load, attempt, status: 'success', data, error: null });
      } catch (error) {
        if (!cancelled) setResult({ load, attempt, status: 'error', data: null, error });
      }
    });
    return () => { cancelled = true; controller.abort(); };
  }, [load, request.attempt]);

  const retry = useCallback(() => setRequest(({ attempt }) => ({ attempt: attempt + 1, silent: false })), []);
  const refresh = useCallback(() => setRequest(({ attempt }) => ({ attempt: attempt + 1, silent: true })), []);

  const sameSource = result?.load === load;
  let state;
  if (sameSource && result.attempt === request.attempt) {
    state = { status: result.status, data: result.data, error: result.error, refreshing: false };
  } else if (sameSource && request.silent && result.status === 'success') {
    state = { status: 'success', data: result.data, error: null, refreshing: true };
  } else {
    state = { status: 'loading', data: null, error: null, refreshing: false };
  }
  return { ...state, retry, refresh };
}
