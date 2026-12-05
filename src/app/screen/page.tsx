"use client";

import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BrandMark } from "@/components/BrandMark";
import { FestiveBg } from "@/components/FestiveBg";
import { RoundIntro } from "@/components/RoundIntro";
import { Scoreboard } from "@/components/Scoreboard";
import { TimerRing } from "@/components/TimerRing";
import { useCountdown } from "@/hooks/useCountdown";
import { useGamePoll } from "@/hooks/useGamePoll";
import { formatCorrect } from "@/lib/format";

export default function ScreenPage() {
  const { state, error, loading } = useGamePoll(undefined, {
    intervalMs: 1000,
    hiddenIntervalMs: 15_000,
    pauseWhenHidden: true,
    maxBackoffMs: 20_000,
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

  const hasTimer = (state?.timeLimit ?? 0) > 0;
  const remaining = useCountdown(
    state?.questionStartedAt,
    state?.timeLimit ?? 60,
    state?.serverTime,
    state?.phase === "question" && !state?.showAnswer && hasTimer,
  );

  const leader = useMemo(() => state?.teams[0], [state?.teams]);

  if (loading && !state) {
    return (
      <FestiveBg>
        <div className="screen-tv flex min-h-dvh items-center justify-center text-3xl text-[#3D2E34]">
          Загрузка экрана…
        </div>
      </FestiveBg>
    );
  }

  const q = state?.question;

  return (
    <FestiveBg>
      <main className="screen-tv safe-top mx-auto flex min-h-dvh w-full max-w-[1920px] flex-col px-6 py-5 safe-bottom sm:px-8 md:px-10 md:py-8 xl:px-14 xl:py-10">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4 md:mb-8">
          <div className="min-w-0 scale-110 origin-left xl:scale-125">
            <BrandMark size="md" subtitle="Семейная викторина" centered={false} />
          </div>
          {playUrl && (
            <div className="glass ios-card celebrate-pulse flex items-center gap-4 p-3 sm:gap-5 sm:p-4">
              <QRCodeSVG
                value={playUrl}
                size={128}
                bgColor="transparent"
                fgColor="#3D2E34"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C4A574] sm:text-sm xl:text-base">
                  Сканируйте и играйте
                </p>
                <p className="max-w-[14rem] truncate text-sm font-medium text-[#3D2E34] sm:max-w-[18rem] xl:max-w-[22rem] xl:text-base">
                  {playUrl}
                </p>
              </div>
            </div>
          )}
        </header>

        {error && (
          <p className="mb-4 rounded-xl bg-[#F6E6E6] px-4 py-3 text-xl text-danger">
            {error}
          </p>
        )}

        <div className="grid flex-1 gap-6 xl:grid-cols-[1.55fr_0.85fr] xl:gap-8">
          <section className="glass-strong ios-card flex flex-col p-6 sm:p-8 md:p-10 xl:p-12">
            {state?.phase === "lobby" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <span className="festive-ribbon mb-5 text-base xl:text-lg">
                  Ждём гостей
                </span>
                <h2 className="font-display mb-4 text-5xl text-[#3D2E34] sm:text-6xl xl:text-7xl 2xl:text-8xl">
                  Добро пожаловать!
                </h2>
                <p className="mb-5 max-w-3xl text-xl text-[#3D2E34]/75 sm:text-2xl xl:text-3xl">
                  Подключайтесь с телефона по QR-коду. Ждём старта от ведущего.
                </p>
                <p className="rounded-full bg-[#C47A8A]/12 px-6 py-3 text-2xl font-semibold text-[#C47A8A] xl:text-3xl">
                  Игроков: {state.playerCount}
                </p>
              </div>
            )}

            {state?.phase === "round" && state.roundIntro && (
              <RoundIntro round={state.roundIntro} large />
            )}

            {(state?.phase === "question" || state?.phase === "reveal") && q && (
              <div className="flex flex-1 flex-col">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 xl:mb-8">
                  <div>
                    {q.roundName && (
                      <p className="mb-1 text-sm font-semibold uppercase tracking-[0.18em] text-[#C47A8A] xl:text-base">
                        {q.roundName}
                      </p>
                    )}
                    <p className="text-base font-bold uppercase tracking-[0.2em] text-[#C4A574] xl:text-lg">
                      Вопрос {q.index + 1} из {q.total}
                    </p>
                  </div>
                  {state.phase === "question" && !state.showAnswer && hasTimer && (
                    <TimerRing
                      remaining={remaining}
                      total={state.timeLimit}
                      large
                    />
                  )}
                </div>

                <h2 className="mb-6 text-4xl font-black leading-tight text-[#3D2E34] sm:text-5xl xl:mb-8 xl:text-6xl 2xl:text-7xl">
                  {q.text}
                </h2>

                {q.note && (
                  <p className="mb-6 text-xl text-[#3D2E34]/60 xl:text-2xl">
                    {q.note}
                  </p>
                )}

                {q.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={q.image}
                    alt=""
                    className="mb-6 max-h-72 w-full rounded-3xl object-cover xl:max-h-96"
                  />
                )}

                {q.type === "choice" && q.options && !state.showAnswer && (
                  <div className="mt-auto grid gap-4 sm:grid-cols-2 xl:gap-5">
                    {q.options.map((opt) => (
                      <div
                        key={opt}
                        className="rounded-3xl border border-[#3D2E34]/10 bg-white/80 px-5 py-5 text-center text-2xl font-semibold text-[#3D2E34] xl:px-6 xl:py-7 xl:text-3xl 2xl:text-4xl"
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}

                {q.type === "truefalse" && !state.showAnswer && (
                  <div className="mt-auto grid gap-4 sm:grid-cols-2 xl:gap-5">
                    <div className="rounded-3xl bg-emerald-100/80 px-5 py-7 text-center text-3xl font-bold text-emerald-800 xl:text-4xl 2xl:text-5xl">
                      Верно
                    </div>
                    <div className="rounded-3xl bg-[#F6E6E6]/80 px-5 py-7 text-center text-3xl font-bold text-danger xl:text-4xl 2xl:text-5xl">
                      Неверно
                    </div>
                  </div>
                )}

                {(q.type === "text" || q.type === "number") &&
                  !state.showAnswer && (
                    <div className="mt-auto rounded-3xl border border-[#3D2E34]/10 bg-white/70 px-8 py-10 text-center">
                      <p className="text-2xl font-semibold text-[#3D2E34] xl:text-3xl 2xl:text-4xl">
                        Ответ вводите на телефоне
                      </p>
                    </div>
                  )}

                {state.showAnswer && (
                  <div className="answer-pop mt-auto rounded-3xl border-2 border-[#C4A574] bg-[#F7F1E8] px-8 py-10 text-center xl:px-10 xl:py-12">
                    <p className="text-base font-semibold uppercase tracking-wider text-[#C4A574] xl:text-lg">
                      Правильный ответ
                    </p>
                    <p className="mt-3 text-5xl font-black text-[#3D2E34] xl:text-6xl 2xl:text-7xl">
                      {formatCorrect(q.correct)}
                    </p>
                    <p className="mt-4 text-xl text-[#3D2E34]/60 xl:text-2xl">
                      Ответили: {state.answersCount} игроков
                    </p>
                  </div>
                )}
              </div>
            )}

            {state?.phase === "finished" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <span className="festive-ribbon mb-5 text-base xl:text-lg">
                  Итоги вечера
                </span>
                <h2 className="font-display mb-4 text-6xl text-[#3D2E34] xl:text-7xl 2xl:text-8xl">
                  Поздравляем!
                </h2>
                {leader && (
                  <p
                    className="mb-3 text-3xl font-bold xl:text-4xl 2xl:text-5xl"
                    style={{ color: leader.color }}
                  >
                    Победа команды «{leader.name}»
                  </p>
                )}
                <p className="text-2xl text-[#3D2E34]/70 xl:text-3xl">
                  с результатом {leader?.score ?? 0}
                </p>
              </div>
            )}
          </section>

          <aside className="glass ios-card flex flex-col p-5 sm:p-6 md:p-8 xl:p-9">
            <h3 className="mb-5 text-base font-bold uppercase tracking-[0.2em] text-[#3D2E34]/60 xl:text-lg">
              Рейтинг команд
            </h3>
            {state && <Scoreboard teams={state.teams} large animate />}
            <p className="mt-auto pt-8 text-center text-sm text-[#3D2E34]/45 xl:text-base">
              Обновление раз в ~1 секунду
            </p>
          </aside>
        </div>
      </main>
    </FestiveBg>
  );
}
