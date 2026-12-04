"use client";

import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { FestiveBg } from "@/components/FestiveBg";
import { Scoreboard } from "@/components/Scoreboard";
import { TimerRing } from "@/components/TimerRing";
import { useCountdown } from "@/hooks/useCountdown";
import { useGamePoll } from "@/hooks/useGamePoll";
import { formatCorrect } from "@/lib/format";

export default function ScreenPage() {
  const { state, error, loading } = useGamePoll(undefined, {
    intervalMs: 1000,
    hiddenIntervalMs: 5000,
    pauseWhenHidden: true,
    maxBackoffMs: 8000,
  });
  const [playUrl, setPlayUrl] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fromEnv = process.env.NEXT_PUBLIC_APP_URL;
    const next =
      fromEnv && typeof fromEnv === "string"
        ? `${fromEnv.replace(/\/$/, "")}/play`
        : typeof window !== "undefined"
          ? `${window.location.origin}/play`
          : "";

    queueMicrotask(() => {
      if (!cancelled && next) setPlayUrl(next);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const remaining = useCountdown(
    state?.questionStartedAt,
    state?.timeLimit ?? 60,
    state?.serverTime,
    state?.phase === "question" && !state?.showAnswer,
  );

  const leader = useMemo(() => state?.teams[0], [state?.teams]);

  if (loading && !state) {
    return (
      <FestiveBg>
        <div className="flex min-h-dvh items-center justify-center text-2xl text-[#2A3D38]">
          Загрузка экрана…
        </div>
      </FestiveBg>
    );
  }

  const q = state?.question;

  return (
    <FestiveBg>
      <main className="safe-top mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-3 py-4 safe-bottom sm:px-6 md:px-8 md:py-8">
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3 md:mb-6 md:gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89A4E] sm:text-sm">
              Семейная викторина
            </p>
            <h1 className="font-display text-[2rem] leading-tight text-[#2A3D38] sm:text-4xl md:text-5xl">
              Юбилей Сашеньки
            </h1>
          </div>
          {playUrl && (
            <div className="flex items-center gap-3 rounded-2xl border border-ink/10 bg-white/75 p-2.5 shadow-sm backdrop-blur sm:gap-4 sm:rounded-3xl sm:p-3">
              <QRCodeSVG value={playUrl} size={80} bgColor="transparent" fgColor="#2A3D38" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2A3D38]/55 sm:text-xs">
                  Сканируйте и играйте
                </p>
                <p className="max-w-[10rem] truncate text-xs font-medium text-[#2A3D38] sm:max-w-[14rem] sm:text-sm">
                  {playUrl}
                </p>
              </div>
            </div>
          )}
        </header>

        {error && (
          <p className="mb-4 rounded-xl bg-[#F3E4E4] px-4 py-2 text-danger">{error}</p>
        )}

        <div className="grid flex-1 gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          <section className="flex flex-col rounded-2xl border border-ink/10 bg-white/70 p-4 shadow-sm backdrop-blur sm:rounded-3xl sm:p-6 md:p-10">
            {state?.phase === "lobby" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <h2 className="font-display mb-3 text-4xl text-[#2A3D38] sm:mb-4 sm:text-5xl md:text-6xl">
                  Добро пожаловать!
                </h2>
                <p className="mb-2 max-w-xl text-base text-[#2A3D38]/75 sm:text-xl">
                  Подключайтесь с телефона по QR-коду. Ждём старта от ведущего.
                </p>
                <p className="text-lg font-semibold text-[#3F6F64]">
                  Игроков: {state.playerCount}
                </p>
              </div>
            )}

            {(state?.phase === "question" || state?.phase === "reveal") && q && (
              <div className="flex flex-1 flex-col">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#B89A4E]">
                    Вопрос {q.index + 1} из {q.total}
                    {q.roundIndex != null && q.roundTotal != null
                      ? ` · Раунд ${q.roundIndex + 1}/${q.roundTotal}`
                      : ""}
                  </p>
                  {state.phase === "question" && !state.showAnswer && (
                    <TimerRing
                      remaining={remaining}
                      total={state.timeLimit}
                      large
                    />
                  )}
                </div>

                <h2 className="mb-6 text-3xl font-black leading-tight text-[#2A3D38] md:text-5xl">
                  {q.text}
                </h2>

                {q.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={q.image}
                    alt=""
                    className="mb-6 max-h-64 w-full rounded-3xl object-cover"
                  />
                )}

                {q.type === "choice" && q.options && !state.showAnswer && (
                  <div className="mt-auto grid gap-3 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <div
                        key={opt}
                        className="rounded-2xl border border-[#2A3D38]/10 bg-white/80 px-4 py-4 text-center text-lg font-semibold text-[#2A3D38] md:text-xl"
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}

                {q.type === "truefalse" && !state.showAnswer && (
                  <div className="mt-auto grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-emerald-100/80 px-4 py-5 text-center text-2xl font-bold text-emerald-800">
                      Верно
                    </div>
                    <div className="rounded-2xl bg-[#F3E4E4]/80 px-4 py-5 text-center text-2xl font-bold text-danger">
                      Неверно
                    </div>
                  </div>
                )}

                {state.showAnswer && (
                  <div className="answer-pop mt-auto rounded-3xl border-2 border-[#B89A4E] bg-[#F7F2E4] px-6 py-8 text-center">
                    <p className="text-sm font-semibold uppercase tracking-wider text-[#B89A4E]">
                      Правильный ответ
                    </p>
                    <p className="mt-2 text-4xl font-black text-[#2A3D38] md:text-5xl">
                      {formatCorrect(q.correct)}
                    </p>
                    <p className="mt-3 text-[#2A3D38]/60">
                      Ответили: {state.answersCount} игроков
                    </p>
                  </div>
                )}
              </div>
            )}

            {state?.phase === "finished" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <h2 className="font-display mb-3 text-5xl text-[#2A3D38] md:text-6xl">
                  Поздравляем!
                </h2>
                {leader && (
                  <p className="mb-2 text-2xl font-bold" style={{ color: leader.color }}>
                    Победа команды «{leader.name}»
                  </p>
                )}
                <p className="text-lg text-[#2A3D38]/70">с результатом {leader?.score ?? 0}</p>
              </div>
            )}
          </section>

          <aside className="flex flex-col rounded-3xl border border-white/50 bg-white/65 p-5 shadow-sm backdrop-blur md:p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#2A3D38]/60">
              Рейтинг команд
            </h3>
            {state && <Scoreboard teams={state.teams} animate />}
            <p className="mt-auto pt-6 text-center text-xs text-[#2A3D38]/45">
              Обновление до 1 секунды
            </p>
          </aside>
        </div>
      </main>
    </FestiveBg>
  );
}
