"use client";

import { useEffect, useState } from "react";
import { FestiveBg } from "@/components/FestiveBg";
import { Scoreboard } from "@/components/Scoreboard";
import { useGamePoll } from "@/hooks/useGamePoll";
import { formatCorrect } from "@/lib/format";

export default function HostPage() {
  const [pin, setPin] = useState("");
  const [authed, setAuthed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const { state, error, refresh } = useGamePoll(undefined, {
    intervalMs: 1200,
    hiddenIntervalMs: 8000,
    pauseWhenHidden: true,
    maxBackoffMs: 12_000,
  });

  useEffect(() => {
    const check = async () => {
      setCheckingSession(true);
      try {
        const res = await fetch("/api/host/session", { cache: "no-store" });
        const data = await res.json();
        setAuthed(Boolean(data.authed));
      } catch {
        setAuthed(false);
      } finally {
        setCheckingSession(false);
      }
    };
    check();
  }, []);

  async function loginWithPin() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/host/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка входа");
      setAuthed(true);
      await refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Ошибка входа");
      setAuthed(false);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await fetch("/api/host/session", { method: "DELETE" });
    } finally {
      setAuthed(false);
      setPin("");
    }
  }

  async function hostAction(
    action: string,
    extra: Record<string, unknown> = {},
  ) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/host", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setAuthed(false);
          throw new Error("Сессия истекла, войдите снова");
        }
        throw new Error(data.error || "Ошибка");
      }
      await refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    await loginWithPin();
  }

  if (checkingSession) {
    return (
      <FestiveBg>
        <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center px-5 py-10">
          <p className="text-sm text-[#2A3D38]/70">Проверяем сессию ведущего…</p>
        </main>
      </FestiveBg>
    );
  }

  if (!authed) {
    return (
      <FestiveBg>
        <main className="safe-top mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-8 safe-bottom">
          <p className="mb-1 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B89A4E]">
            Юбилей Сашеньки
          </p>
          <h1 className="font-display mb-2 text-center text-[2.4rem] text-[#2A3D38]">
            Ведущий
          </h1>
          <p className="mb-6 text-center text-sm text-[#2A3D38]/70">
            Введите PIN из переменной окружения HOST_PIN
          </p>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="PIN"
              className="rounded-2xl border border-[#3F6F64]/25 bg-white/90 px-4 py-3.5 text-center text-xl tracking-[0.3em] outline-none ring-[#B89A4E] focus:ring-2"
              required
            />
            {message && (
              <p className="text-center text-sm text-danger">{message}</p>
            )}
            <button
              type="submit"
              disabled={busy || !pin}
              className="btn-press rounded-2xl bg-[#2A3D38] py-3.5 font-bold text-white disabled:opacity-50"
            >
              Войти
            </button>
          </form>
        </main>
      </FestiveBg>
    );
  }

  const q = state?.question;
  const phaseLabel =
    state?.phase === "lobby"
      ? "Лобби"
      : state?.phase === "question"
        ? "Вопрос"
        : state?.phase === "reveal"
          ? "Ответ показан"
          : "Финиш";

  return (
    <FestiveBg>
      <main className="safe-top mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-5 safe-bottom">
        <header className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-[2rem] text-[#2A3D38]">Пульт</h1>
            <p className="text-sm text-[#2A3D38]/65">Фаза: {phaseLabel}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-semibold text-[#2A3D38]/50 underline"
          >
            Выйти
          </button>
        </header>

        {(error || message) && (
          <p className="mb-3 rounded-xl bg-[#F3E4E4] px-3 py-2 text-sm text-danger">
            {message || error}
          </p>
        )}

        {q && (
          <div className="mb-4 rounded-2xl border border-white/50 bg-white/70 p-4 backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B89A4E]">
              Вопрос {(q.index ?? 0) + 1} / {q.total}
              {q.roundIndex != null && q.roundTotal != null
                ? ` · Раунд ${q.roundIndex + 1}/${q.roundTotal}`
                : ""}
            </p>
            <p className="mt-1 font-semibold text-[#2A3D38]">{q.text}</p>
            {state?.showAnswer && (
              <p className="mt-2 text-sm font-bold text-emerald-700">
                Ответ: {formatCorrect(q.correct)}
              </p>
            )}
            <p className="mt-2 text-xs text-[#2A3D38]/55">
              Ответов от игроков: {state?.answersCount ?? 0} · Игроков:{" "}
              {state?.playerCount ?? 0}
            </p>
          </div>
        )}

        {!q && state?.phase === "lobby" && (
          <div className="mb-4 rounded-2xl bg-white/70 p-4 text-center text-sm text-[#2A3D38]/75">
            Игроков онлайн: <strong>{state.playerCount}</strong>. Нажмите
            «Следующий вопрос», чтобы начать.
          </div>
        )}

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={busy || state?.phase === "finished"}
            onClick={() => hostAction("next")}
            className="btn-press rounded-2xl bg-[#3F6F64] py-4 text-base font-bold text-white shadow-md disabled:opacity-40"
          >
            Следующий вопрос
          </button>
          <button
            type="button"
            disabled={busy || state?.phase !== "question" || !!state?.showAnswer}
            onClick={() => hostAction("reveal")}
            className="btn-press rounded-2xl bg-[#B89A4E] py-4 text-base font-bold text-[#2A3D38] shadow-md disabled:opacity-40"
          >
            Показать ответ
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("Сбросить игру полностью?")) hostAction("reset");
            }}
            className="btn-press rounded-2xl border-2 border-[#2A3D38]/25 bg-white/80 py-3 text-sm font-bold text-[#2A3D38] sm:col-span-2"
          >
            Сбросить игру
          </button>
        </div>

        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#2A3D38]/70">
          Баллы команд
        </h2>
        <div className="mb-4 space-y-3">
          {(state?.teams ?? []).map((team) => (
            <div
              key={team.id}
              className="flex items-center gap-2 rounded-2xl bg-white/75 px-3 py-2"
            >
              <span
                className="min-w-24 font-bold"
                style={{ color: team.color }}
              >
                {team.name}
              </span>
              <span className="flex-1 tabular-nums font-black text-[#2A3D38]">
                {team.score}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  hostAction("adjustScore", { teamId: team.id, delta: -100 })
                }
                className="h-10 w-10 rounded-xl bg-[#2A3D38]/10 text-lg font-bold"
              >
                −
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  hostAction("adjustScore", { teamId: team.id, delta: 100 })
                }
                className="h-10 w-10 rounded-xl bg-[#2A3D38]/10 text-lg font-bold"
              >
                +
              </button>
            </div>
          ))}
        </div>

        {state && <Scoreboard teams={state.teams} compact />}
      </main>
    </FestiveBg>
  );
}
