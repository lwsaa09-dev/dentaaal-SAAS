"use client";

import { useCallback, useEffect, useState } from "react";

export async function apiGet<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) {
    throw new Error(payload?.error ?? `Erreur ${response.status}`);
  }
  return payload as T;
}

export async function apiSend<T>(
  url: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!response.ok) {
    throw new Error(payload?.error ?? `Erreur ${response.status}`);
  }
  return payload as T;
}

export type ApiState<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

/** Tiny data-fetching hook (no external dependency, always server-side data). */
export function useApi<T>(url: string | null): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(url));
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) {
      setData(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    apiGet<T>(url)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : "Erreur");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [url, tick]);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  return { data, loading, error, refresh };
}

/** Navigates to /patients and asks the page to open a specific record. */
let pendingSearch: { query?: string; patientId?: number } | null = null;

export function setPendingPatientSearch(value: { query?: string; patientId?: number }): void {
  pendingSearch = value;
}

export function takePendingPatientSearch(): { query?: string; patientId?: number } | null {
  const value = pendingSearch;
  pendingSearch = null;
  return value;
}
