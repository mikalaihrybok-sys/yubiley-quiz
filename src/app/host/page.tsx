"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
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
    intervalMs: 2500,
    hiddenIntervalMs: 15_000,
    pauseWhenHidden: true,
    maxBackoffMs: 20_000,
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
          <p className="text-sm text-[#3D2E34]/70">Проверяем сессию ведущего…</p>
        </main>
      </FestiveBg>
    );
  }

  if (!authed) {
    return (
      <FestiveBg>
        <main className="safe-top mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-8 safe-bottom">
          <div className="glass-strong ios-card festive-frame celebrate-pulse mb-5 px-4 py-6 text-center">
            <BrandMark size="sm" />
            <h2 className="mt-4 text-lg font-bold text-[#3D2E34]">Пульт ведущего</h2>
            <p className="vibrancy mt-1 text-sm">
              Введите PIN из переменной окружения HOST_PIN
            </p>
          </div>
          <form onSubmit={handleLogin} className="glass ios-card flex flex-col gap-3 p-4">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="PIN"
              className="rounded-[18px] border border-white/60 bg-white/55 px-4 py-3.5 text-center text-xl tracking-[0.3em] outline-none ring-[#C4A574]/40 backdrop-blur focus:ring-2"
              required
            />
            {message && (
              <p className="text-center text-sm text-danger">{message}</p>
            )}
            <button
              type="submit"
              disabled={busy || !pin}
              className="btn-press btn-primary touch-btn disabled:opacity-50"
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
      : state?.phase === "round"
        ? "Анонс раунда"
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
            <h1 className="font-display text-[2rem] text-[#3D2E34]">Пульт</h1>
            <p className="text-sm text-[#3D2E34]/65">Фаза: {phaseLabel}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-semibold text-[#3D2E34]/50 underline"
          >
            Выйти
          </button>
        </header>

        {(error || message) && (
          <p className="mb-3 rounded-xl bg-[#F6E6E6] px-3 py-2 text-sm text-danger">
            {message || error}
          </p>
        )}

        {state?.phase === "round" && state.roundIntro && (
          <div className="glass ios-card celebrate-pulse mb-4 p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C4A574]">
              Раунд {state.roundIntro.index + 1} / {state.roundIntro.total}
            </p>
            <p className="mt-2 font-display text-3xl text-[#3D2E34]">
              {state.roundIntro.name}
            </p>
            <p className="mt-2 text-sm text-[#3D2E34]/65">
              На экране идёт анимация перехода. Нажмите «Начать раунд».
            </p>
          </div>
        )}

        {q && (state?.phase === "question" || state?.phase === "reveal") && (
          <div className="glass ios-card mb-4 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C4A574]">
              Вопрос {(q.index ?? 0) + 1} / {q.total}
              {q.roundName ? ` · ${q.roundName}` : ""}
            </p>
            <p className="mt-1 font-semibold text-[#3D2E34]">{q.text}</p>
            {q.hostNote && (
              <p className="mt-3 rounded-xl border border-[#C4A574]/40 bg-[#C4A574]/15 px-3 py-2 text-sm font-semibold text-[#6F5A2E]">
                Ведущему: {q.hostNote}
              </p>
            )}
            {q.hint && (
              <p className="mt-2 text-xs text-[#3D2E34]/60">
                Подсказка игрокам: {q.hint}
              </p>
            )}
            {q.note && (
              <p className="mt-1 text-xs text-[#3D2E34]/55">{q.note}</p>
            )}
            {(q.noTimer || q.timeLimit === 0) && (
              <p className="mt-2 text-xs font-semibold text-[#C47A8A]">
                Без таймера — сами решаете, когда показать ответ
              </p>
            )}
            {state?.showAnswer && (
              <p className="mt-2 text-sm font-bold text-emerald-700">
                Ответ: {formatCorrect(q.correct)}
              </p>
            )}
            <p className="mt-2 text-xs text-[#3D2E34]/55">
              Ответов от игроков: {state?.answersCount ?? 0} · Игроков:{" "}
              {state?.playerCount ?? 0}
            </p>
            {state?.canFinish ? (
              <p className="mt-3 rounded-xl bg-[#C47A8A]/12 px-3 py-2 text-sm font-semibold text-[#C47A8A]">
                Это финальный вопрос — нажмите «Завершить игру»
              </p>
            ) : state?.canNextRound ? (
              <p className="mt-3 rounded-xl bg-[#C47A8A]/12 px-3 py-2 text-sm font-semibold text-[#C47A8A]">
                Это последний вопрос раунда — дальше «Следующий раунд»
              </p>
            ) : null}
          </div>
        )}

        {!q && state?.phase === "lobby" && (
          <div className="mb-4 rounded-2xl bg-white/70 p-4 text-center text-sm text-[#3D2E34]/75">
            Игроков онлайн: <strong>{state.playerCount}</strong>. Нажмите
            «Следующий раунд», чтобы объявить первый этап.
          </div>
        )}

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {state?.canStartRound ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => hostAction("startRound")}
              className="btn-press btn-primary touch-btn py-4 text-base disabled:opacity-40 sm:col-span-2"
            >
              Начать раунд
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy || !state?.canNextQuestion}
                onClick={() => hostAction("next")}
                className="btn-press btn-primary touch-btn py-4 text-base disabled:opacity-40"
              >
                Следующий вопрос
              </button>
              <button
                type="button"
                disabled={
                  busy || state?.phase !== "question" || !!state?.showAnswer
                }
                onClick={() => hostAction("reveal")}
                className="btn-press btn-secondary touch-btn py-4 text-base disabled:opacity-40"
              >
                Показать ответ
              </button>
              <button
                type="button"
                disabled={busy || !state?.canNextRound}
                onClick={() => hostAction("nextRound")}
                className={`btn-press touch-btn py-4 text-base sm:col-span-2 disabled:opacity-40 ${
                  state?.canNextRound
                    ? "bg-gradient-to-b from-[#D4B56A] to-[#C4A574] font-bold text-[#3D2E34] shadow-md"
                    : "btn-secondary"
                }`}
              >
                {state?.phase === "lobby"
                  ? "Начать игру / раунд 1"
                  : state?.canFinish
                    ? "Завершить игру"
                    : "Следующий раунд"}
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (confirm("Сбросить игру полностью?")) hostAction("reset");
            }}
            className="btn-press rounded-2xl border-2 border-[#3D2E34]/25 bg-white/80 py-3 text-sm font-bold text-[#3D2E34] sm:col-span-2"
          >
            Сбросить игру
          </button>
        </div>

        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#3D2E34]/70">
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
              <span className="flex-1 tabular-nums font-black text-[#3D2E34]">
                {team.score}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  hostAction("adjustScore", { teamId: team.id, delta: -100 })
                }
                className="h-10 w-10 rounded-xl bg-[#3D2E34]/10 text-lg font-bold"
              >
                −
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  hostAction("adjustScore", { teamId: team.id, delta: 100 })
                }
                className="h-10 w-10 rounded-xl bg-[#3D2E34]/10 text-lg font-bold"
              >
                +
              </button>
            </div>
          ))}
        </div>

        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#3D2E34]/70">
          Игроки и команды
        </h2>
        <div className="mb-4 space-y-2">
          {(state?.players ?? []).length === 0 ? (
            <p className="rounded-2xl bg-white/70 px-3 py-3 text-center text-sm text-[#3D2E34]/65">
              Пока никто не подключился
            </p>
          ) : (
            (state?.players ?? []).map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2 rounded-2xl bg-white/75 px-3 py-2"
              >
                <span className="min-w-0 flex-1 truncate font-semibold text-[#3D2E34]">
                  {p.name}
                </span>
                <select
                  value={p.teamId}
                  disabled={busy}
                  onChange={(e) =>
                    hostAction("setPlayerTeam", {
                      playerId: p.id,
                      teamId: e.target.value,
                    })
                  }
                  className="max-w-[45%] rounded-xl border border-[#3D2E34]/15 bg-white/90 px-2 py-2 text-sm font-semibold outline-none"
                  style={{
                    color:
                      state?.teams.find((t) => t.id === p.teamId)?.color ??
                      "#3D2E34",
                  }}
                >
                  {(state?.teams ?? []).map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </div>
            ))
          )}
        </div>

        {state && <Scoreboard teams={state.teams} compact />}
      </main>
    </FestiveBg>
  );
}
