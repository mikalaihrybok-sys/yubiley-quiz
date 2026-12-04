export type QuestionType = "choice" | "truefalse" | "number";

export type GamePhase = "lobby" | "question" | "reveal" | "finished";

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options?: string[];
  correct: string | number | boolean;
  points: number;
  timeLimit?: number;
  roundIndex?: number;
  roundTotal?: number;
  roundId?: string;
  roundName?: string;
  /** Допустимое отклонение для числовых ответов */
  tolerance?: number;
  image?: string;
}

export interface Team {
  id: string;
  name: string;
  score: number;
  color: string;
  accent: string;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
}

export interface AnswerRecord {
  playerId: string;
  teamId: string;
  answer: string | number | boolean;
  correct: boolean;
  points: number;
  answeredAt: number;
  timeMs: number;
}

export interface GameState {
  phase: GamePhase;
  questionIndex: number;
  questionStartedAt: number | null;
  timeLimit: number;
  showAnswer: boolean;
  teams: Team[];
  players: Record<string, Player>;
  /** Ключ: `${questionIndex}:${playerId}` */
  answers: Record<string, AnswerRecord>;
  updatedAt: number;
}

/** Публичное состояние без правильного ответа (пока не reveal) */
export interface PublicQuestion {
  id: string;
  type: QuestionType;
  text: string;
  options?: string[];
  points: number;
  timeLimit: number;
  image?: string;
  index: number;
  total: number;
  roundIndex?: number;
  roundTotal?: number;
  roundId?: string;
  roundName?: string;
  correct?: string | number | boolean;
}

export interface PublicGameState {
  phase: GamePhase;
  questionIndex: number;
  questionStartedAt: number | null;
  timeLimit: number;
  showAnswer: boolean;
  teams: Team[];
  players: Player[];
  playerCount: number;
  question: PublicQuestion | null;
  answersCount: number;
  /** Ответы текущего игрока по вопросам (для /play) */
  myAnswer?: AnswerRecord | null;
  serverTime: number;
  updatedAt: number;
}

export type HostAction =
  | { action: "next" }
  | { action: "reveal" }
  | { action: "reset" }
  | { action: "adjustScore"; teamId: string; delta: number }
  | { action: "setPhase"; phase: GamePhase };

export const TEAMS: Omit<Team, "score">[] = [
  {
    id: "scarlet",
    name: "Алые",
    color: "#C6284A",
    accent: "#FFD6DE",
  },
  {
    id: "azure",
    name: "Лазурные",
    color: "#1E6BB8",
    accent: "#D6EBFF",
  },
  {
    id: "emerald",
    name: "Изумрудные",
    color: "#1B7A4A",
    accent: "#D4F5E4",
  },
  {
    id: "amber",
    name: "Янтарные",
    color: "#C47A00",
    accent: "#FFE8C2",
  },
];

export const DEFAULT_TIME_LIMIT = 30;
export const POLL_INTERVAL_MS = 1500;
export const GAME_KEY = "yubiley:game";
