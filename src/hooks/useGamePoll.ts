"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicGameState } from "@/lib/types";
import { POLL_INTERVAL_MS } from "@/lib/types";

interface UseGamePollOptions {
  intervalMs?: number;
  hiddenIntervalMs?: number;
  pauseWhenHidden?: boolean;
  maxBackoffMs?: number;
}

interface StateMeta {
  updatedAt: number;
}

export function useGamePoll(
  playerId?: string | null,
  options: UseGamePollOptions = {},
) {
  const [state, setState] = useState<PublicGameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isStale, setIsStale] = useState(false);
  const playerIdRef = useRef(playerId);
  const updatedAtRef = useRef<number | null>(null);
  const etagRef = useRef<string | null>(null);
  const loadedRef = useRef(false);
  const failCountRef = useRef(0);

  const {
    intervalMs = POLL_INTERVAL_MS,
    hiddenIntervalMs = 10_000,
    pauseWhenHidden = true,
    maxBackoffMs = 20_000,
  } = options;

  useEffect(() => {
    playerIdRef.current = playerId;
  }, [playerId]);

  const fetchMeta = useCallback(async (): Promise<StateMeta | null> => {
    const res = await fetch("/api/state/meta", {
      cache: "no-store",
      headers: etagRef.current
        ? { "If-None-Match": etagRef.current }
        : undefined,
    });

    if (res.status === 304) {
      return null;
    }
    if (!res.ok) throw new Error("Не удалось проверить изменения");

    const etag = res.headers.get("ETag");
    if (etag) etagRef.current = etag;

    return (await res.json()) as StateMeta;
  }, []);

  const refresh = useCallback(async () => {
    const qs = playerIdRef.current
      ? `?playerId=${encodeURIComponent(playerIdRef.current)}`
      : "";

    const res = await fetch(`/api/state${qs}`, { cache: "no-store" });
    if (!res.ok) throw new Error("Не удалось загрузить состояние");

    const data = (await res.json()) as PublicGameState;
    updatedAtRef.current = data.updatedAt;
    setState(data);
    setError(null);
    setIsStale(false);
    failCountRef.current = 0;
    loadedRef.current = true;
    setLoading(false);
    return data;
  }, []);

  const refreshIfChanged = useCallback(async () => {
    if (!loadedRef.current) {
      await refresh();
      return true;
    }

    const meta = await fetchMeta();
    if (!meta) {
      setError(null);
      setIsStale(false);
      failCountRef.current = 0;
      return false;
    }

    const changed =
      updatedAtRef.current === null || meta.updatedAt > updatedAtRef.current;

    if (changed) {
      await refresh();
      return true;
    }

    setError(null);
    setIsStale(false);
    failCountRef.current = 0;
    return false;
  }, [fetchMeta, refresh]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const schedule = (delay: number) => {
      timer = setTimeout(tick, delay);
    };

    const calcBackoff = () => {
      const retry = Math.min(failCountRef.current, 6);
      return Math.min(intervalMs * 2 ** retry, maxBackoffMs);
    };

    const tick = async () => {
      if (cancelled) return;

      const hidden =
        typeof document !== "undefined" ? document.hidden : false;
      const baseDelay = hidden ? hiddenIntervalMs : intervalMs;

      if (pauseWhenHidden && hidden) {
        schedule(baseDelay);
        return;
      }

      try {
        await refreshIfChanged();
        if (!cancelled) schedule(baseDelay);
      } catch (e) {
        failCountRef.current += 1;
        setError(e instanceof Error ? e.message : "Ошибка сети");
        setIsStale(true);
        setLoading(false);
        if (!cancelled) {
          schedule(calcBackoff());
        }
      }
    };

    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    hiddenIntervalMs,
    intervalMs,
    maxBackoffMs,
    pauseWhenHidden,
    refreshIfChanged,
  ]);

  return { state, error, loading, isStale, refresh };
}
