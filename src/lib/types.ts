export type QuestionType = "choice" | "truefalse" | "number" | "text";

export type GamePhase = "lobby" | "round" | "question" | "reveal" | "finished";

export interface RoundIntroInfo {
  index: number;
  total: number;
  id: string;
  name: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  options?: string[];
  correct: string | number | boolean;
  points: number;
  /** null / 0 / noTimer — без таймера */
  timeLimit?: number | null;
  noTimer?: boolean;
  /** Допустимые варианты для type=text (без учёта регистра) */
  accept?: string[];
  hint?: string;
  note?: string;
  /** Подсказка ведущему (Spotify и т.п.) */
  host?: string;
  roundIndex?: number;
  roundTotal?: number;
  roundId?: string;
  roundName?: string;
  /** Допустимое отклонение для числовых ответов */
  tolerance?: number;
  maxDiff?: number;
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
  /** Какой раунд сейчас показываем на intro-экране */
  roundIntroIndex: number | null;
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
  /** 0 = без таймера */
  timeLimit: number;
  noTimer?: boolean;
  hint?: string;
  note?: string;
  hostNote?: string;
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
  roundIntro: RoundIntroInfo | null;
  canNextQuestion: boolean;
  canNextRound: boolean;
  canStartRound: boolean;
  canFinish: boolean;
  /** Ответы текущего игрока по вопросам (для /play) */
  myAnswer?: AnswerRecord | null;
  /** Актуальные данные игрока с сервера (команда может быть изменена ведущим) */
  me?: Player | null;
  serverTime: number;
  updatedAt: number;
}

export type HostAction =
  | { action: "next" }
  | { action: "nextRound" }
  | { action: "startRound" }
  | { action: "reveal" }
  | { action: "reset" }
  | { action: "adjustScore"; teamId: string; delta: number }
  | { action: "setPlayerTeam"; playerId: string; teamId: string }
  | { action: "setPhase"; phase: GamePhase };

export const TEAMS: Omit<Team, "score">[] = [
  {
    id: "scarlet",
    name: "Бумеры — бабушки и дедушки (самые авторитетные)",
    color: "#C47A8A",
    accent: "#F3E1E6",
  },
  {
    id: "azure",
    name: "Миллениалы (пережили 90-е)",
    color: "#6A8FB0",
    accent: "#E4EEF5",
  },
  {
    id: "emerald",
    name: "Зумеры (ниче не умеют)",
    color: "#6A9A86",
    accent: "#E2F0E9",
  },
  {
    id: "amber",
    name: "Иксы (забытое поколение)",
    color: "#C4A574",
    accent: "#F3EBD8",
  },
];

export const DEFAULT_TIME_LIMIT = 60;
/** Опрос состояния (~1 с — быстрее реакция на экране и у игроков) */
export const POLL_INTERVAL_MS = 1000;
export const GAME_KEY = "yubiley:game";
