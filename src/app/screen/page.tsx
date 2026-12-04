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
    state?.timeLimit ?? 30,
    state?.serverTime,
    state?.phase === "question" && !state?.showAnswer,
  );

  const leader = useMemo(() => state?.teams[0], [state?.teams]);

  if (loading && !state) {
    return (
      <FestiveBg>
        <div className="flex min-h-dvh items-center justify-center text-2xl text-[#5C1A2E]">
          Загрузка экрана…
        </div>
      </FestiveBg>
    );
  }

  const q = state?.question;

  return (
    <FestiveBg>
      <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-4 py-6 md:px-8 md:py-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#C9A227]">
              Семейная викторина
            </p>
            <h1 className="font-display text-4xl text-[#5C1A2E] md:text-5xl">
              Юбилей
            </h1>
          </div>
          {playUrl && (
            <div className="flex items-center gap-4 rounded-3xl border border-white/60 bg-white/75 p-3 shadow-sm backdrop-blur">
              <QRCodeSVG value={playUrl} size={88} bgColor="transparent" fgColor="#5C1A2E" />
              <div className="hidden sm:block">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5C1A2E]/55">
                  Сканируйте и играйте
                </p>
                <p className="max-w-[14rem] truncate text-sm font-medium text-[#5C1A2E]">
                  {playUrl}
                </p>
              </div>
            </div>
          )}
        </header>

        {error && (
          <p className="mb-4 rounded-xl bg-rose-100 px-4 py-2 text-rose-800">{error}</p>
        )}

        <div className="grid flex-1 gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          <section className="flex flex-col rounded-3xl border border-white/50 bg-white/65 p-6 shadow-sm backdrop-blur md:p-10">
            {state?.phase === "lobby" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <h2 className="font-display mb-4 text-5xl text-[#5C1A2E] md:text-6xl">
                  Добро пожаловать!
                </h2>
                <p className="mb-2 max-w-xl text-xl text-[#5C1A2E]/75">
                  Подключайтесь с телефона по QR-коду. Ждём старта от ведущего.
                </p>
                <p className="text-lg font-semibold text-[#C6284A]">
                  Игроков: {state.playerCount}
                </p>
              </div>
            )}

            {(state?.phase === "question" || state?.phase === "reveal") && q && (
              <div className="flex flex-1 flex-col">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#C9A227]">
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

                <h2 className="mb-6 text-3xl font-black leading-tight text-[#5C1A2E] md:text-5xl">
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
                        className="rounded-2xl border border-[#5C1A2E]/10 bg-white/80 px-4 py-4 text-center text-lg font-semibold text-[#5C1A2E] md:text-xl"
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
                    <div className="rounded-2xl bg-rose-100/80 px-4 py-5 text-center text-2xl font-bold text-rose-800">
                      Неверно
                    </div>
                  </div>
                )}

                {state.showAnswer && (
                  <div className="answer-pop mt-auto rounded-3xl border-2 border-[#C9A227] bg-[#FFF8E7] px-6 py-8 text-center">
                    <p className="text-sm font-semibold uppercase tracking-wider text-[#C9A227]">
                      Правильный ответ
                    </p>
                    <p className="mt-2 text-4xl font-black text-[#5C1A2E] md:text-5xl">
                      {formatCorrect(q.correct)}
                    </p>
                    <p className="mt-3 text-[#5C1A2E]/60">
                      Ответили: {state.answersCount} игроков
                    </p>
                  </div>
                )}
              </div>
            )}

            {state?.phase === "finished" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <h2 className="font-display mb-3 text-5xl text-[#5C1A2E] md:text-6xl">
                  Поздравляем!
                </h2>
                {leader && (
                  <p className="mb-2 text-2xl font-bold" style={{ color: leader.color }}>
                    Победа команды «{leader.name}»
                  </p>
                )}
                <p className="text-lg text-[#5C1A2E]/70">с результатом {leader?.score ?? 0}</p>
              </div>
            )}
          </section>

          <aside className="flex flex-col rounded-3xl border border-white/50 bg-white/65 p-5 shadow-sm backdrop-blur md:p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#5C1A2E]/60">
              Рейтинг команд
            </h3>
            {state && <Scoreboard teams={state.teams} animate />}
            <p className="mt-auto pt-6 text-center text-xs text-[#5C1A2E]/45">
              Обновление до 1 секунды
            </p>
          </aside>
        </div>
      </main>
    </FestiveBg>
  );
}
