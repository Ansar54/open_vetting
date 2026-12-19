"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorText } from "./api";

/** Minimal fetch-on-mount hook; the API is the source of truth. */
export function useData<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      setData(await api<T>(path));
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [path]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount
    void reload();
  }, [reload]);

  return { data, setData, error, reload };
}
