import questionsData from "../../questions.json";
import type { Question } from "./types";
import { DEFAULT_TIME_LIMIT } from "./types";

type QuestionsJsonV2 = {
  rounds: Array<{
    id?: string;
    name?: string;
    title?: string;
    questions: Question[];
  }>;
};

type QuestionsJsonV3 = {
  rounds: Array<{
    id?: string;
    name?: string;
    title?: string;
  }>;
  questions: Array<Question & { round?: string }>;
};

function flattenQuestions(data: unknown): Question[] {
  // Backward compatible: old format was just an array of questions.
  if (Array.isArray(data)) {
    return (data as Question[]).map((q) => ({
      ...q,
      roundIndex: 0,
      roundTotal: 1,
      roundId: q.roundId ?? "main",
      roundName: q.roundName ?? "Раунд 1",
    }));
  }

  const obj = data as Partial<QuestionsJsonV2> | null | undefined;
  if (!obj || !Array.isArray(obj.rounds)) {
    throw new Error("Некорректный формат questions.json: ожидается массив или объект с rounds");
  }
  const rounds = obj.rounds;

  // Format A: rounds + top-level questions[] with `round` key on each question.
  const byRound = data as Partial<QuestionsJsonV3>;
  if (Array.isArray(byRound.questions)) {
    const roundTotal = rounds.length;
    const roundMap = new Map(
      rounds.map((round, roundIndex) => [
        round.id ?? `round-${roundIndex + 1}`,
        {
          roundIndex,
          roundTotal,
          roundId: round.id ?? `round-${roundIndex + 1}`,
          roundName: round.name ?? round.title ?? `Раунд ${roundIndex + 1}`,
        },
      ]),
    );

    return byRound.questions.map((q) => {
      const selected =
        (q.round ? roundMap.get(q.round) : undefined) ??
        ({
          roundIndex: 0,
          roundTotal,
          roundId: "main",
          roundName: rounds[0]?.name ?? rounds[0]?.title ?? "Раунд 1",
        } as const);

      return { ...q, ...selected };
    });
  }

  const roundTotal = rounds.length;
  const out: Question[] = [];

  rounds.forEach((round, roundIndex) => {
    if (!Array.isArray(round.questions)) {
      return;
    }

    const meta = {
      roundIndex,
      roundTotal,
      roundId: round.id ?? `round-${roundIndex + 1}`,
      roundName: round.name ?? round.title ?? `Раунд ${roundIndex + 1}`,
    };

    round.questions.forEach((q) => {
      out.push({ ...q, ...meta });
    });
  });

  return out;
}

export const questions = flattenQuestions(questionsData);

export function getQuestion(index: number): Question | null {
  if (index < 0 || index >= questions.length) return null;
  return questions[index];
}

export function getTimeLimit(question: Question): number {
  return question.timeLimit ?? DEFAULT_TIME_LIMIT;
}

export function normalizeAnswer(
  type: Question["type"],
  value: string | number | boolean,
): string | number | boolean {
  if (type === "truefalse") {
    if (typeof value === "boolean") return value;
    const s = String(value).toLowerCase().trim();
    return s === "true" || s === "верно" || s === "да" || s === "1";
  }
  if (type === "number") {
    const n = typeof value === "number" ? value : Number(String(value).replace(",", ".").trim());
    return Number.isFinite(n) ? n : NaN;
  }
  return String(value).trim();
}

export function isAnswerCorrect(
  question: Question,
  raw: string | number | boolean,
): boolean {
  const answer = normalizeAnswer(question.type, raw);
  const correct = normalizeAnswer(question.type, question.correct);

  if (question.type === "number") {
    if (typeof answer !== "number" || Number.isNaN(answer)) return false;
    const tolerance = question.tolerance ?? 0;
    return Math.abs(answer - Number(correct)) <= tolerance;
  }

  if (question.type === "truefalse") {
    return answer === correct;
  }

  return String(answer).toLowerCase() === String(correct).toLowerCase();
}

/**
 * Чем быстрее верный ответ — тем больше баллов.
 * Минимум ~40% от базовых очков при ответе в самый конец таймера.
 */
export function calculatePoints(
  basePoints: number,
  timeMs: number,
  timeLimitSec: number,
): number {
  const limitMs = Math.max(timeLimitSec, 1) * 1000;
  const ratio = Math.min(Math.max(timeMs / limitMs, 0), 1);
  const factor = 1 - ratio * 0.6;
  return Math.max(1, Math.round(basePoints * factor));
}
