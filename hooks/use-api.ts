"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchJson, postJson } from "@/lib/fetcher";
import { errorMessage } from "@/lib/utils";

interface ApiState<T> {
  key: string | null;
  data: T | null;
  error: string | null;
}

/**
 * GET a JSON endpoint whenever `url` changes (pass null to skip).
 * Keeps the previous data while a new request is loading.
 */
export function useApi<T>(url: string | null) {
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<ApiState<T>>({ key: null, data: null, error: null });
  const requestKey = url ? `${url}#${nonce}` : null;

  useEffect(() => {
    if (!url || !requestKey) return;
    const controller = new AbortController();
    fetchJson<T>(url, { signal: controller.signal })
      .then((data) => setState({ key: requestKey, data, error: null }))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState((s) => ({ key: requestKey, data: s.data, error: errorMessage(err) }));
      });
    return () => controller.abort();
  }, [url, requestKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const loading = requestKey !== null && state.key !== requestKey;

  return { data: state.data, error: loading ? null : state.error, loading, reload };
}

/**
 * POST that re-runs automatically when `body` changes (pass null to skip).
 * Useful for computed endpoints (risk, logistics) driven by form state.
 */
export function usePostQuery<T>(url: string, body: unknown | null) {
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<ApiState<T>>({ key: null, data: null, error: null });
  const payload = body === null ? null : JSON.stringify(body);
  const requestKey = payload === null ? null : `${url}|${payload}#${nonce}`;

  useEffect(() => {
    if (payload === null || requestKey === null) return;
    const controller = new AbortController();
    fetchJson<T>(url, { method: "POST", body: payload, signal: controller.signal })
      .then((data) => setState({ key: requestKey, data, error: null }))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState((s) => ({ key: requestKey, data: s.data, error: errorMessage(err) }));
      });
    return () => controller.abort();
  }, [url, payload, requestKey]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  const loading = requestKey !== null && state.key !== requestKey;
  return { data: state.data, error: loading ? null : state.error, loading, reload };
}

/** Imperative POST with loading/error state, for forms and "Run analysis" buttons. */
export function useMutation<TBody, TResult>(url: string) {
  const [data, setData] = useState<TResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = useCallback(
    async (body: TBody): Promise<TResult | null> => {
      setLoading(true);
      setError(null);
      try {
        const result = await postJson<TResult>(url, body);
        setData(result);
        return result;
      } catch (err) {
        setError(errorMessage(err));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [url],
  );

  return { data, error, loading, run, setData };
}
