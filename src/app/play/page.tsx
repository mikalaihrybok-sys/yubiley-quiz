"use client";

import { useEffect, useMemo, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { FestiveBg } from "@/components/FestiveBg";
import { RoundIntro } from "@/components/RoundIntro";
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
  const [textInput, setTextInput] = useState("");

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
    intervalMs: 3000,
    hiddenIntervalMs: 20_000,
    pauseWhenHidden: true,
    maxBackoffMs: 30_000,
  });
  const hasTimer = (state?.timeLimit ?? 0) > 0;
  const remaining = useCountdown(
    state?.questionStartedAt,
    state?.timeLimit ?? 60,
    state?.serverTime,
    state?.phase === "question" && !state?.showAnswer && hasTimer,
  );

  const myAnswer = localResult ?? state?.myAnswer ?? null;
  const locked =
    !!myAnswer ||
    state?.phase !== "question" ||
    !!state?.showAnswer ||
    (hasTimer && remaining <= 0);

  const myTeam = useMemo(
    () => state?.teams.find((t) => t.id === player?.teamId),
    [state?.teams, player?.teamId],
  );

  useEffect(() => {
    queueMicrotask(() => {
      setLocalResult(null);
      setNumberInput("");
      setTextInput("");
    });
  }, [state?.questionIndex]);

  // Если ведущий сменил команду — подтягиваем с сервера
  useEffect(() => {
    if (!state?.me || !player) return;
    if (
      state.me.id === player.id &&
      (state.me.teamId !== player.teamId || state.me.name !== player.name)
    ) {
      const next = state.me;
      queueMicrotask(() => {
        setPlayer(next);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      });
    }
  }, [state?.me, player]);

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
        <div className="flex min-h-dvh items-center justify-center text-[#3D2E34]">
          Загрузка…
        </div>
      </FestiveBg>
    );
  }

  if (!player) {
    return (
      <FestiveBg>
        <main className="safe-top mx-auto flex min-h-dvh w-full max-w-sm flex-col px-4 py-6 safe-bottom">
          <div className="glass-strong ios-card festive-frame celebrate-pulse mb-5 px-4 py-5 text-center">
            <BrandMark size="sm" />
            <h2 className="mt-4 text-lg font-bold text-[#3D2E34]">Присоединиться</h2>
            <p className="vibrancy mt-1 text-sm">Имя и команда — и можно играть</p>
          </div>
          <form onSubmit={handleJoin} className="glass ios-card flex flex-col gap-5 p-4">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-[#3D2E34]">Ваше имя</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
                required
                placeholder="Например, Маша"
                className="rounded-[18px] border border-white/60 bg-white/55 px-4 py-3.5 text-lg outline-none ring-[#C4A574]/40 backdrop-blur focus:ring-2"
              />
            </label>

            <fieldset>
              <legend className="mb-3 text-sm font-semibold text-[#3D2E34]">
                Команда
              </legend>
              <div className="grid grid-cols-2 gap-2.5">
                {TEAMS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTeamId(t.id)}
                    className={`btn-press min-h-14 rounded-[18px] border px-3 py-3.5 text-base font-bold transition ${
                      teamId === t.id
                        ? "scale-[1.02] shadow-md"
                        : "glass-thin opacity-90"
                    }`}
                    style={{
                      borderColor: teamId === t.id ? t.color : "transparent",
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
              <p className="text-center text-sm text-danger">{joinError}</p>
            )}

            <button
              type="submit"
              disabled={joining || !name.trim()}
              className="btn-press btn-primary touch-btn mt-1 py-4 text-lg disabled:opacity-50"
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
      <main className="safe-top mx-auto flex min-h-dvh w-full max-w-sm flex-col px-4 py-4 safe-bottom">
        <header className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#3D2E34]/60">Вы играете за</p>
            <p className="font-bold" style={{ color: myTeam?.color }}>
              {myTeam?.name ?? "—"} · {player.name}
            </p>
          </div>
          <button
            type="button"
            onClick={leave}
            className="text-xs font-semibold text-[#3D2E34]/50 underline"
          >
            Выйти
          </button>
        </header>

        {error && (
          <p className="mb-3 rounded-xl bg-[#F6E6E6] px-3 py-2 text-sm text-danger">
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
            <div className="glass-strong ios-card celebrate-pulse mb-5 w-full px-4 py-6">
              <span className="festive-ribbon mb-3">Скоро старт</span>
              <h2 className="font-display mb-2 text-4xl text-[#3D2E34]">Ожидание</h2>
              <p className="vibrancy text-sm">
                Ведущий скоро запустит первый вопрос. Игроков:{" "}
                <strong className="text-ink">{state.playerCount}</strong>
              </p>
            </div>
            <div className="w-full">
              <Scoreboard teams={state.teams} compact />
            </div>
          </section>
        )}

        {state?.phase === "round" && state.roundIntro && (
          <section className="flex flex-1 flex-col">
            <RoundIntro round={state.roundIntro} />
            <div className="mt-4 w-full">
              <Scoreboard teams={state.teams} compact />
            </div>
          </section>
        )}

        {(state?.phase === "question" || state?.phase === "reveal") && q && (
          <section className="flex flex-1 flex-col">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C4A574]">
                  {q.roundName ? `${q.roundName} · ` : ""}
                  Вопрос {q.index + 1} / {q.total}
                </p>
                <p className="text-xs text-[#3D2E34]/55">до {q.points} баллов</p>
              </div>
              {state.phase === "question" && !state.showAnswer && hasTimer && (
                <TimerRing remaining={remaining} total={state.timeLimit} />
              )}
            </div>

            <h2 className="mb-4 text-[1.2rem] font-bold leading-snug text-[#3D2E34] sm:text-xl">
              {q.text}
            </h2>

            {(q.hint || q.note) && (
              <div className="mb-4 space-y-1.5">
                {q.hint && (
                  <p className="rounded-xl bg-[#C4A574]/15 px-3 py-2 text-sm font-medium text-[#8A7348]">
                    Подсказка: {q.hint}
                  </p>
                )}
                {q.note && (
                  <p className="text-sm text-[#3D2E34]/60">{q.note}</p>
                )}
              </div>
            )}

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
                className={`answer-pop glass ios-card mb-4 px-4 py-5 text-center ${
                  myAnswer.correct
                    ? "border-[#8FBF9F]/60"
                    : "border-[#E0B8B8]/70"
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
                  <p className="mt-2 text-sm font-semibold text-[#3D2E34]">
                    Правильный ответ: {formatCorrect(q.correct)}
                  </p>
                )}
              </div>
            ) : state.showAnswer || state.phase === "reveal" ? (
              <div className="answer-pop glass ios-card mb-4 border-[#C4A574]/50 px-4 py-5 text-center">
                <p className="text-sm font-semibold text-[#3D2E34]/70">
                  Правильный ответ
                </p>
                <p className="mt-1 text-2xl font-black text-[#3D2E34]">
                  {formatCorrect(q.correct)}
                </p>
                <p className="mt-2 text-sm text-[#3D2E34]/60">Вы не успели ответить</p>
              </div>
            ) : (
              <AnswerControls
                type={q.type}
                options={q.options}
                locked={locked || submitting}
                numberInput={numberInput}
                setNumberInput={setNumberInput}
                textInput={textInput}
                setTextInput={setTextInput}
                onSubmit={submitAnswer}
              />
            )}

            <div className="mt-auto pt-4">
              <p className="mb-2 text-center text-xs text-[#3D2E34]/50">
                Ответов: {state.answersCount}
              </p>
              <Scoreboard teams={state.teams} compact />
            </div>
          </section>
        )}

        {state?.phase === "finished" && (
          <section className="flex flex-1 flex-col items-center justify-center">
            <div className="glass-strong ios-card festive-frame celebrate-pulse mb-5 w-full px-4 py-6 text-center">
              <span className="festive-ribbon mb-3">Поздравляем</span>
              <h2 className="font-display mb-2 text-4xl text-[#3D2E34]">Финиш!</h2>
              <p className="vibrancy text-sm">
                Спасибо за игру — вот итоговый рейтинг
              </p>
            </div>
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
  textInput,
  setTextInput,
  onSubmit,
}: {
  type: string;
  options?: string[];
  locked: boolean;
  numberInput: string;
  setNumberInput: (v: string) => void;
  textInput: string;
  setTextInput: (v: string) => void;
  onSubmit: (a: string | number | boolean) => void;
}) {
  if (type === "truefalse") {
    return (
      <div className="grid grid-cols-1 gap-3">
        <BigButton disabled={locked} onClick={() => onSubmit(true)} color="#5A9A78">
          Верно
        </BigButton>
        <BigButton disabled={locked} onClick={() => onSubmit(false)} color="#C47A8A">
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
          className="rounded-[18px] border border-white/60 bg-white/55 px-4 py-4 text-center text-2xl font-bold outline-none ring-[#C4A574]/40 backdrop-blur focus:ring-2 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={locked || !numberInput.trim()}
          className="btn-press btn-primary touch-btn disabled:opacity-40"
        >
          Ответить
        </button>
      </form>
    );
  }

  if (type === "text") {
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (textInput.trim() === "") return;
          onSubmit(textInput.trim());
        }}
      >
        <input
          type="text"
          inputMode="text"
          autoCapitalize="sentences"
          autoComplete="off"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          disabled={locked}
          placeholder="Название песни…"
          className="rounded-[18px] border border-white/60 bg-white/55 px-4 py-4 text-center text-xl font-bold outline-none ring-[#C4A574]/40 backdrop-blur focus:ring-2 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={locked || !textInput.trim()}
          className="btn-press btn-primary touch-btn disabled:opacity-40"
        >
          Ответить
        </button>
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
          color="#3D2E34"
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
      className="btn-press touch-btn glass-strong min-h-14 w-full px-4 py-4 text-[1.05rem] font-bold shadow-md transition disabled:cursor-not-allowed disabled:opacity-40"
      style={{ color, borderColor: `${color}33` }}
    >
      {children}
    </button>
  );
}
