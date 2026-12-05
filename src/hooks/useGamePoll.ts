"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicGameState } from "@/lib/types";
import { POLL_INTERVAL_MS } from "@/lib/types";

interface UseGamePollOptions {
  intervalMs?: number;
  hiddenIntervalMs?: number;
  pauseWhenHidden?: boolean;
  maxBackoffMs?: number;
  requestTimeoutMs?: number;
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
  const etagRef = useRef<string | null>(null);
  const failCountRef = useRef(0);
  const hasStateRef = useRef(false);

  const {
    intervalMs = POLL_INTERVAL_MS,
    hiddenIntervalMs = 20_000,
    pauseWhenHidden = true,
    maxBackoffMs = 30_000,
    requestTimeoutMs = 8_000,
  } = options;

  useEffect(() => {
    playerIdRef.current = playerId;
  }, [playerId]);

  const refresh = useCallback(async (force = false) => {
    const qs = playerIdRef.current
      ? `?playerId=${encodeURIComponent(playerIdRef.current)}`
      : "";

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);

    try {
      const res = await fetch(`/api/state${qs}`, {
        cache: "no-store",
        signal: controller.signal,
        headers:
          !force && etagRef.current
            ? { "If-None-Match": etagRef.current }
            : undefined,
      });

      if (res.status === 304) {
        failCountRef.current = 0;
        setError(null);
        setIsStale(false);
        setLoading(false);
        return null;
      }

      if (!res.ok) throw new Error("Не удалось загрузить состояние");

      const etag = res.headers.get("ETag");
      if (etag) etagRef.current = etag;

      const data = (await res.json()) as PublicGameState;
      hasStateRef.current = true;
      failCountRef.current = 0;
      setState(data);
      setError(null);
      setIsStale(false);
      setLoading(false);
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }, [requestTimeoutMs]);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const schedule = (delay: number) => {
      timer = setTimeout(tick, delay);
    };

    const calcBackoff = () => {
      const retry = Math.min(failCountRef.current, 5);
      return Math.min(intervalMs * 2 ** retry, maxBackoffMs);
    };

    const tick = async () => {
      if (cancelled) return;

      const hidden =
        typeof document !== "undefined" ? document.hidden : false;

      if (pauseWhenHidden && hidden) {
        schedule(hiddenIntervalMs);
        return;
      }

      try {
        await refresh(false);
        if (!cancelled) schedule(intervalMs);
      } catch {
        failCountRef.current += 1;
        // На слабом интернете не сбрасываем старый экран — только помечаем «залипло»
        setIsStale(true);
        setLoading(false);
        if (!hasStateRef.current) {
          setError("Слабый интернет, пробуем ещё…");
        } else if (failCountRef.current >= 3) {
          setError("Слабый интернет, показываем последнее состояние");
        }
        if (!cancelled) schedule(calcBackoff());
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
    refresh,
  ]);

  const forceRefresh = useCallback(async () => {
    try {
      await refresh(true);
    } catch {
      setIsStale(true);
    }
  }, [refresh]);

  return { state, error, loading, isStale, refresh: forceRefresh };
}
