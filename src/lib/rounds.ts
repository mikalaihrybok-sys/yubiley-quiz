import { questions } from "./questions";
import type { Question } from "./types";

export interface RoundMeta {
  index: number;
  total: number;
  id: string;
  name: string;
  firstQuestionIndex: number;
  lastQuestionIndex: number;
}

function buildRounds(): RoundMeta[] {
  const map = new Map<string, RoundMeta>();

  questions.forEach((q, questionIndex) => {
    const id = q.roundId ?? `round-${(q.roundIndex ?? 0) + 1}`;
    const existing = map.get(id);
    if (!existing) {
      map.set(id, {
        index: q.roundIndex ?? map.size,
        total: q.roundTotal ?? 1,
        id,
        name: q.roundName ?? `Раунд ${(q.roundIndex ?? 0) + 1}`,
        firstQuestionIndex: questionIndex,
        lastQuestionIndex: questionIndex,
      });
      return;
    }
    existing.lastQuestionIndex = questionIndex;
  });

  return [...map.values()].sort((a, b) => a.index - b.index);
}

export const rounds = buildRounds();

export function getRoundByIndex(index: number): RoundMeta | null {
  return rounds.find((r) => r.index === index) ?? null;
}

export function getRoundForQuestion(questionIndex: number): RoundMeta | null {
  const q = questions[questionIndex];
  if (!q) return null;
  return getRoundByIndex(q.roundIndex ?? 0);
}

export function isLastQuestionInRound(questionIndex: number): boolean {
  const round = getRoundForQuestion(questionIndex);
  if (!round) return questionIndex >= questions.length - 1;
  return questionIndex === round.lastQuestionIndex;
}

export function nextQuestionStaysInRound(questionIndex: number): boolean {
  const next = questionIndex + 1;
  if (next < 0 || next >= questions.length) return false;
  const current = questions[questionIndex];
  const upcoming = questions[next];
  if (!current || !upcoming) return false;
  return (current.roundIndex ?? 0) === (upcoming.roundIndex ?? 0);
}

export function getNextRoundAfterQuestion(questionIndex: number): RoundMeta | null {
  const current = getRoundForQuestion(questionIndex);
  if (!current) return getRoundByIndex(0);
  return getRoundByIndex(current.index + 1);
}

export function getQuestionRoundLabel(q: Question | null | undefined): string {
  if (!q || q.roundIndex == null || q.roundTotal == null) return "";
  return `Раунд ${q.roundIndex + 1}/${q.roundTotal}`;
}
