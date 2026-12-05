"use client";

import type { RoundIntroInfo } from "@/lib/types";

interface RoundIntroProps {
  round: RoundIntroInfo;
  large?: boolean;
}

export function RoundIntro({ round, large = false }: RoundIntroProps) {
  return (
    <div className="round-intro flex flex-1 flex-col items-center justify-center text-center">
      <div className={`glass-strong ios-card festive-frame celebrate-pulse w-full max-w-2xl ${large ? "px-8 py-12" : "px-5 py-8"}`}>
        <div className="round-burst mb-4" aria-hidden />
        <p className="round-badge mb-4">
          Раунд {round.index + 1} из {round.total}
        </p>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C4A574]">
          Следующий этап
        </p>
        <h2
          className={`font-display leading-tight text-[#3D2E34] ${
            large ? "text-5xl md:text-6xl" : "text-4xl"
          }`}
        >
          {round.name}
        </h2>
        <div className="mt-5 flex items-center justify-center gap-2">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#C4A574]/70" />
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C47A8A]/80">
            Приготовьтесь
          </span>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#C4A574]/70" />
        </div>
      </div>
    </div>
  );
}
