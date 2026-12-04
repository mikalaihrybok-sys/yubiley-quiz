"use client";

import { useEffect, useState } from "react";

export function useCountdown(
  startedAt: number | null | undefined,
  timeLimitSec: number,
  serverTime?: number,
  enabled = true,
) {
  const [remaining, setRemaining] = useState(timeLimitSec);

  useEffect(() => {
    let cancelled = false;

    if (!enabled || !startedAt) {
      queueMicrotask(() => {
        if (!cancelled) setRemaining(timeLimitSec);
      });
      return;
    }

    const offset = serverTime ? Date.now() - serverTime : 0;

    const tick = () => {
      const now = Date.now() - offset;
      const elapsed = (now - startedAt) / 1000;
      setRemaining(Math.max(0, Math.ceil(timeLimitSec - elapsed)));
    };

    tick();
    const id = setInterval(tick, 200);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [startedAt, timeLimitSec, serverTime, enabled]);

  return remaining;
}
