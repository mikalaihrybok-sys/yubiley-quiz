"use client";

import type { Team } from "@/lib/types";

interface ScoreboardProps {
  teams: Team[];
  compact?: boolean;
  animate?: boolean;
}

export function Scoreboard({ teams, compact = false, animate = true }: ScoreboardProps) {
  const maxScore = Math.max(...teams.map((t) => t.score), 1);

  return (
    <div className={`flex flex-col ${compact ? "gap-2.5" : "gap-3"}`}>
      {teams.map((team, i) => {
        const width = Math.max(10, (team.score / maxScore) * 100);
        return (
          <div
            key={team.id}
            className={`glass relative overflow-hidden ios-card ${
              animate ? "score-row" : ""
            }`}
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div
              className="absolute inset-y-0 left-0 opacity-80 transition-all duration-700 ease-out"
              style={{
                width: `${width}%`,
                background: `linear-gradient(90deg, ${team.accent}, ${team.color}28)`,
              }}
            />
            <div
              className={`relative z-10 flex items-center justify-between ${
                compact ? "px-3.5 py-2.5" : "px-4 py-3.5"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex items-center justify-center rounded-full font-bold text-white shadow-sm ${
                    compact ? "h-7 w-7 text-xs" : "h-9 w-9 text-sm"
                  }`}
                  style={{ backgroundColor: team.color }}
                >
                  {i + 1}
                </span>
                <span
                  className={`font-semibold tracking-wide ${
                    compact ? "text-sm" : "text-base"
                  }`}
                  style={{ color: team.color }}
                >
                  {team.name}
                </span>
              </div>
              <span
                className={`tabular-nums font-black tracking-tight ${
                  compact ? "text-lg" : "text-2xl"
                }`}
                style={{ color: team.color }}
              >
                {team.score}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
