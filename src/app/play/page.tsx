"use client";

import { useEffect, useMemo, useState } from "react";
import { FestiveBg } from "@/components/FestiveBg";
import { Scoreboard } from "@/components/Scoreboard";
import { TimerRing } from "@/components/TimerRing";
import { useCountdown } from "@/hooks/useCountdown";
import { useGamePoll } from "@/hooks/useGamePoll";
import { formatCorrect } from "@/lib/format";
import { TEAMS, type AnswerRecord, type Player } from "@/lib/types";

const STORAGE_KEY = "yubiley-player";

export default function PlayPage() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [teamId, setTeamId] = useState(TEAMS[0].id);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [localResult, setLocalResult] = useState<AnswerRecord | null>(null);
  const [numberInput, setNumberInput] = useState("");

  useEffect(() => {
    let cancelled = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Player;
        queueMicrotask(() => {
          if (!cancelled) setPlayer(parsed);
        });
      }
    } catch {
      /* ignore */
    }
    queueMicrotask(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const { state, error, loading, isStale, refresh } = useGamePoll(player?.id, {
    intervalMs: 1800,
    hiddenIntervalMs: 12_000,
    pauseWhenHidden: true,
    maxBackoffMs: 20_000,
  });
  const remaining = useCountdown(
    state?.questionStartedAt,
    state?.timeLimit ?? 30,
    state?.serverTime,
    state?.phase === "question" && !state?.showAnswer,
  );

  const myAnswer = localResult ?? state?.myAnswer ?? null;
  const locked =
    !!myAnswer ||
    state?.phase !== "question" ||
    !!state?.showAnswer ||
    remaining <= 0;

  const myTeam = useMemo(
    () => state?.teams.find((t) => t.id === player?.teamId),
    [state?.teams, player?.teamId],
  );

  useEffect(() => {
    queueMicrotask(() => {
      setLocalResult(null);
      setNumberInput("");
    });
  }, [state?.questionIndex]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    setJoinError(null);
    try {
      const res = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, teamId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      setPlayer(data.player);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data.player));
      await refresh();
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Ошибка");
    } finally {
      setJoining(false);
    }
  }

  async function submitAnswer(answer: string | number | boolean) {
    if (!player || locked || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId: player.id, answer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ошибка");
      setLocalResult(data.result);
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Не удалось отправить ответ");
    } finally {
      setSubmitting(false);
    }
  }

  function leave() {
    localStorage.removeItem(STORAGE_KEY);
    setPlayer(null);
    setLocalResult(null);
  }

  if (!ready || (loading && !state && player)) {
    return (
      <FestiveBg>
        <div className="flex min-h-dvh items-center justify-center text-[#5C1A2E]">
          Загрузка…
        </div>
      </FestiveBg>
    );
  }

  if (!player) {
    return (
      <FestiveBg>
        <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-8 safe-bottom">
          <h1 className="font-display mb-1 text-center text-4xl text-[#5C1A2E]">
            Присоединиться
          </h1>
          <p className="mb-8 text-center text-sm text-[#5C1A2E]/70">
            Введите имя и выберите команду
          </p>
          <form onSubmit={handleJoin} className="flex flex-col gap-5">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-[#5C1A2E]">Ваше имя</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                required
                placeholder="Например, Маша"
                className="rounded-2xl border border-[#C6284A]/20 bg-white/80 px-4 py-3.5 text-lg outline-none ring-[#C9A227] focus:ring-2"
              />
            </label>

            <fieldset>
              <legend className="mb-3 text-sm font-semibold text-[#5C1A2E]">
                Команда
              </legend>
              <div className="grid grid-cols-2 gap-3">
                {TEAMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamId(t.id)}
                    className={`btn-press rounded-2xl border-2 px-3 py-4 text-base font-bold transition ${
                      teamId === t.id
                        ? "scale-[1.02] shadow-md"
                        : "border-transparent bg-white/60 opacity-80"
                    }`}
                    style={{
                      borderColor: teamId === t.id ? t.color : undefined,
                      backgroundColor: teamId === t.id ? t.accent : undefined,
                      color: t.color,
                    }}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </fieldset>

            {joinError && (
              <p className="text-center text-sm text-rose-700">{joinError}</p>
            )}

            <button
              type="submit"
              disabled={joining || !name.trim()}
              className="btn-press mt-2 rounded-2xl bg-[#C6284A] py-4 text-lg font-bold text-white shadow-lg shadow-rose-300/40 disabled:opacity-50"
            >
              {joining ? "Входим…" : "В игру!"}
            </button>
          </form>
        </main>
      </FestiveBg>
    );
  }

  const q = state?.question;

  return (
    <FestiveBg>
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-5 safe-bottom">
        <header className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#5C1A2E]/60">Вы играете за</p>
            <p className="font-bold" style={{ color: myTeam?.color }}>
              {myTeam?.name ?? "—"} · {player.name}
            </p>
          </div>
          <button
            type="button"
            onClick={leave}
            className="text-xs font-semibold text-[#5C1A2E]/50 underline"
          >
            Выйти
          </button>
        </header>

        {error && (
          <p className="mb-3 rounded-xl bg-rose-100 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}
        {isStale && !error && (
          <p className="mb-3 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-800">
            Связь нестабильна, пробуем переподключиться…
          </p>
        )}

        {state?.phase === "lobby" && (
          <section className="flex flex-1 flex-col items-center justify-center text-center">
            <h2 className="font-display mb-3 text-4xl text-[#5C1A2E]">Ожидание</h2>
            <p className="mb-6 text-[#5C1A2E]/75">
              Ведущий скоро запустит первый вопрос. Игроков:{" "}
              <strong>{state.playerCount}</strong>
            </p>
            <div className="w-full">
              <Scoreboard teams={state.teams} compact />
            </div>
          </section>
        )}

        {(state?.phase === "question" || state?.phase === "reveal") && q && (
          <section className="flex flex-1 flex-col">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A227]">
                  Вопрос {q.index + 1} / {q.total}
                  {q.roundIndex != null && q.roundTotal != null
                    ? ` · Раунд ${q.roundIndex + 1}/${q.roundTotal}`
                    : ""}
                </p>
                <p className="text-xs text-[#5C1A2E]/55">до {q.points} баллов</p>
              </div>
              {state.phase === "question" && !state.showAnswer && (
                <TimerRing remaining={remaining} total={state.timeLimit} />
              )}
            </div>

            <h2 className="mb-4 text-xl font-bold leading-snug text-[#5C1A2E] sm:text-2xl">
              {q.text}
            </h2>

            {q.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={q.image}
                alt=""
                className="mb-4 max-h-40 w-full rounded-2xl object-cover"
              />
            )}

            {myAnswer ? (
              <div
                className={`answer-pop mb-4 rounded-2xl border-2 px-4 py-5 text-center ${
                  myAnswer.correct
                    ? "border-emerald-400 bg-emerald-50"
                    : "border-rose-300 bg-rose-50"
                }`}
              >
                <p className="text-2xl font-black">
                  {myAnswer.correct ? "Верно!" : "Неверно"}
                </p>
                <p className="mt-1 text-sm opacity-80">
                  Ваш ответ: {formatCorrect(myAnswer.answer)}
                </p>
                {myAnswer.correct && (
                  <p className="mt-2 text-lg font-bold text-emerald-700">
                    +{myAnswer.points} баллов
                  </p>
                )}
                {state.showAnswer && (
                  <p className="mt-2 text-sm font-semibold text-[#5C1A2E]">
                    Правильный ответ: {formatCorrect(q.correct)}
                  </p>
                )}
              </div>
            ) : state.showAnswer || state.phase === "reveal" ? (
              <div className="answer-pop mb-4 rounded-2xl border-2 border-[#C9A227] bg-[#FFF8E7] px-4 py-5 text-center">
                <p className="text-sm font-semibold text-[#5C1A2E]/70">
                  Правильный ответ
                </p>
                <p className="mt-1 text-2xl font-black text-[#5C1A2E]">
                  {formatCorrect(q.correct)}
                </p>
                <p className="mt-2 text-sm text-[#5C1A2E]/60">Вы не успели ответить</p>
              </div>
            ) : (
              <AnswerControls
                type={q.type}
                options={q.options}
                locked={locked || submitting}
                numberInput={numberInput}
                setNumberInput={setNumberInput}
                onSubmit={submitAnswer}
              />
            )}

            <div className="mt-auto pt-4">
              <p className="mb-2 text-center text-xs text-[#5C1A2E]/50">
                Ответов: {state.answersCount}
              </p>
              <Scoreboard teams={state.teams} compact />
            </div>
          </section>
        )}

        {state?.phase === "finished" && (
          <section className="flex flex-1 flex-col items-center justify-center">
            <h2 className="font-display mb-2 text-4xl text-[#5C1A2E]">Финиш!</h2>
            <p className="mb-6 text-center text-[#5C1A2E]/75">
              Спасибо за игру — вот итоговый рейтинг
            </p>
            <div className="w-full">
              <Scoreboard teams={state.teams} />
            </div>
          </section>
        )}
      </main>
    </FestiveBg>
  );
}

function AnswerControls({
  type,
  options,
  locked,
  numberInput,
  setNumberInput,
  onSubmit,
}: {
  type: string;
  options?: string[];
  locked: boolean;
  numberInput: string;
  setNumberInput: (v: string) => void;
  onSubmit: (a: string | number | boolean) => void;
}) {
  if (type === "truefalse") {
    return (
      <div className="grid grid-cols-1 gap-3">
        <BigButton disabled={locked} onClick={() => onSubmit(true)} color="#1B7A4A">
          Верно
        </BigButton>
        <BigButton disabled={locked} onClick={() => onSubmit(false)} color="#C6284A">
          Неверно
        </BigButton>
      </div>
    );
  }

  if (type === "number") {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (numberInput.trim() === "") return;
          onSubmit(Number(numberInput.replace(",", ".")));
        }}
      >
        <input
          type="number"
          inputMode="decimal"
          value={numberInput}
          onChange={(e) => setNumberInput(e.target.value)}
          disabled={locked}
          placeholder="Ваш ответ"
          className="rounded-2xl border border-[#C6284A]/25 bg-white/90 px-4 py-4 text-center text-2xl font-bold outline-none ring-[#C9A227] focus:ring-2 disabled:opacity-50"
        />
        <BigButton type="submit" disabled={locked || !numberInput.trim()} color="#C6284A">
          Ответить
        </BigButton>
      </form>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      {(options ?? []).map((opt) => (
        <BigButton
          key={opt}
          disabled={locked}
          onClick={() => onSubmit(opt)}
          color="#5C1A2E"
        >
          {opt}
        </BigButton>
      ))}
    </div>
  );
}

function BigButton({
  children,
  onClick,
  disabled,
  color,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  color: string;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="btn-press min-h-14 rounded-2xl px-4 py-4 text-lg font-bold text-white shadow-md transition disabled:cursor-not-allowed disabled:opacity-40"
      style={{ backgroundColor: color }}
    >
      {children}
    </button>
  );
}
