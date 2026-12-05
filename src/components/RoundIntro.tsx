"use client";

import type { RoundIntroInfo } from "@/lib/types";

interface RoundIntroProps {
  round: RoundIntroInfo;
  large?: boolean;
}

export function RoundIntro({ round, large = false }: RoundIntroProps) {
  return (
    <div className="round-intro flex flex-1 flex-col items-center justify-center text-center">
      <div
        className={`glass-strong ios-card festive-frame celebrate-pulse w-full ${
          large ? "max-w-5xl px-10 py-16 xl:px-16 xl:py-20" : "max-w-2xl px-5 py-8"
        }`}
      >
        <div className="round-burst mb-4" aria-hidden />
        <p className={`round-badge mb-4 ${large ? "text-lg xl:text-xl" : ""}`}>
          Раунд {round.index + 1} из {round.total}
        </p>
        <p
          className={`mb-2 font-semibold uppercase tracking-[0.22em] text-[#C4A574] ${
            large ? "text-sm xl:text-base" : "text-[11px]"
          }`}
        >
          Следующий этап
        </p>
        <h2
          className={`font-display leading-tight text-[#3D2E34] ${
            large ? "text-6xl xl:text-7xl 2xl:text-8xl" : "text-4xl"
          }`}
        >
          {round.name}
        </h2>
        <div className="mt-5 flex items-center justify-center gap-2">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#C4A574]/70" />
          <span
            className={`font-semibold uppercase tracking-[0.16em] text-[#C47A8A]/80 ${
              large ? "text-base xl:text-lg" : "text-xs"
            }`}
          >
            Приготовьтесь
          </span>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#C4A574]/70" />
        </div>
      </div>
    </div>
  );
}
