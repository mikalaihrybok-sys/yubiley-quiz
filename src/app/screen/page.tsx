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
    intervalMs: 2500,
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
        <div className="flex min-h-dvh items-center justify-center text-2xl text-[#3D2E34]">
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
            <BrandMark size="sm" subtitle="Семейная викторина" centered={false} />
          </div>
          {playUrl && (
            <div className="glass ios-card celebrate-pulse flex items-center gap-3 p-2.5 sm:gap-4 sm:p-3">
              <QRCodeSVG value={playUrl} size={80} bgColor="transparent" fgColor="#3D2E34" />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#C4A574] sm:text-xs">
                  Сканируйте и играйте
                </p>
                <p className="max-w-[10rem] truncate text-xs font-medium text-[#3D2E34] sm:max-w-[14rem] sm:text-sm">
                  {playUrl}
                </p>
              </div>
            </div>
          )}
        </header>

        {error && (
          <p className="mb-4 rounded-xl bg-[#F6E6E6] px-4 py-2 text-danger">{error}</p>
        )}

        <div className="grid flex-1 gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          <section className="glass-strong ios-card flex flex-col p-4 sm:p-6 md:p-10">
            {state?.phase === "lobby" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <span className="festive-ribbon mb-4">Ждём гостей</span>
                <h2 className="font-display mb-3 text-4xl text-[#3D2E34] sm:mb-4 sm:text-5xl md:text-6xl">
                  Добро пожаловать!
                </h2>
                <p className="mb-3 max-w-xl text-base text-[#3D2E34]/75 sm:text-xl">
                  Подключайтесь с телефона по QR-коду. Ждём старта от ведущего.
                </p>
                <p className="rounded-full bg-[#C47A8A]/12 px-4 py-2 text-lg font-semibold text-[#C47A8A]">
                  Игроков: {state.playerCount}
                </p>
              </div>
            )}

            {state?.phase === "round" && state.roundIntro && (
              <RoundIntro round={state.roundIntro} large />
            )}

            {(state?.phase === "question" || state?.phase === "reveal") && q && (
              <div className="flex flex-1 flex-col">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    {q.roundName && (
                      <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#C47A8A]">
                        {q.roundName}
                      </p>
                    )}
                    <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#C4A574]">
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

                <h2 className="mb-6 text-3xl font-black leading-tight text-[#3D2E34] md:text-5xl">
                  {q.text}
                </h2>

                {(q.hint || q.note) && (
                  <div className="mb-6 space-y-2">
                    {q.hint && (
                      <p className="inline-block rounded-2xl bg-[#C4A574]/18 px-4 py-2 text-base font-semibold text-[#8A7348] md:text-lg">
                        Подсказка: {q.hint}
                      </p>
                    )}
                    {q.note && (
                      <p className="text-base text-[#3D2E34]/60 md:text-lg">
                        {q.note}
                      </p>
                    )}
                  </div>
                )}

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
                        className="rounded-2xl border border-[#3D2E34]/10 bg-white/80 px-4 py-4 text-center text-lg font-semibold text-[#3D2E34] md:text-xl"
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
                    <div className="rounded-2xl bg-[#F6E6E6]/80 px-4 py-5 text-center text-2xl font-bold text-danger">
                      Неверно
                    </div>
                  </div>
                )}

                {(q.type === "text" || q.type === "number") &&
                  !state.showAnswer && (
                    <div className="mt-auto rounded-3xl border border-[#3D2E34]/10 bg-white/70 px-6 py-8 text-center">
                      <p className="text-xl font-semibold text-[#3D2E34] md:text-2xl">
                        Ответ вводите на телефоне
                      </p>
                    </div>
                  )}

                {state.showAnswer && (
                  <div className="answer-pop mt-auto rounded-3xl border-2 border-[#C4A574] bg-[#F7F1E8] px-6 py-8 text-center">
                    <p className="text-sm font-semibold uppercase tracking-wider text-[#C4A574]">
                      Правильный ответ
                    </p>
                    <p className="mt-2 text-4xl font-black text-[#3D2E34] md:text-5xl">
                      {formatCorrect(q.correct)}
                    </p>
                    <p className="mt-3 text-[#3D2E34]/60">
                      Ответили: {state.answersCount} игроков
                    </p>
                  </div>
                )}
              </div>
            )}

            {state?.phase === "finished" && (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <span className="festive-ribbon mb-4">Итоги вечера</span>
                <h2 className="font-display mb-3 text-5xl text-[#3D2E34] md:text-6xl">
                  Поздравляем!
                </h2>
                {leader && (
                  <p className="mb-2 text-2xl font-bold" style={{ color: leader.color }}>
                    Победа команды «{leader.name}»
                  </p>
                )}
                <p className="text-lg text-[#3D2E34]/70">с результатом {leader?.score ?? 0}</p>
              </div>
            )}
          </section>

          <aside className="glass ios-card flex flex-col p-4 sm:p-5 md:p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-[#3D2E34]/60">
              Рейтинг команд
            </h3>
            {state && <Scoreboard teams={state.teams} animate />}
            <p className="mt-auto pt-6 text-center text-xs text-[#3D2E34]/45">
              Обновление раз в ~2–3 секунды
            </p>
          </aside>
        </div>
      </main>
    </FestiveBg>
  );
}
