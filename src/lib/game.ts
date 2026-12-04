import { questions, getQuestion, getTimeLimit } from "./questions";
import type {
  AnswerRecord,
  GamePhase,
  GameState,
  Player,
  PublicGameState,
  PublicQuestion,
  Team,
} from "./types";
import { TEAMS } from "./types";

export function createInitialState(): GameState {
  return {
    phase: "lobby",
    questionIndex: -1,
    questionStartedAt: null,
    timeLimit: 60,
    showAnswer: false,
    teams: TEAMS.map((t) => ({ ...t, score: 0 })),
    players: {},
    answers: {},
    updatedAt: Date.now(),
  };
}

export function toPublicQuestion(
  index: number,
  reveal: boolean,
): PublicQuestion | null {
  const q = getQuestion(index);
  if (!q) return null;

  const pub: PublicQuestion = {
    id: q.id,
    type: q.type,
    text: q.text,
    options: q.options,
    points: q.points,
    timeLimit: getTimeLimit(q),
    image: q.image,
    index,
    total: questions.length,
    roundIndex: q.roundIndex,
    roundTotal: q.roundTotal,
    roundId: q.roundId,
    roundName: q.roundName,
  };

  if (reveal) {
    pub.correct = q.correct;
  }

  return pub;
}

export function countAnswersForQuestion(
  state: GameState,
  questionIndex: number,
): number {
  const prefix = `${questionIndex}:`;
  return Object.keys(state.answers).filter((k) => k.startsWith(prefix)).length;
}

export function toPublicState(
  state: GameState,
  playerId?: string | null,
): PublicGameState {
  const reveal = state.showAnswer || state.phase === "reveal" || state.phase === "finished";
  const question =
    state.questionIndex >= 0
      ? toPublicQuestion(state.questionIndex, reveal)
      : null;

  let myAnswer: AnswerRecord | null | undefined = undefined;
  if (playerId) {
    const key = `${state.questionIndex}:${playerId}`;
    myAnswer = state.answers[key] ?? null;
  }

  return {
    phase: state.phase,
    questionIndex: state.questionIndex,
    questionStartedAt: state.questionStartedAt,
    timeLimit: state.timeLimit,
    showAnswer: reveal,
    teams: [...state.teams].sort((a, b) => b.score - a.score),
    players: Object.values(state.players),
    playerCount: Object.keys(state.players).length,
    question,
    answersCount: countAnswersForQuestion(state, state.questionIndex),
    myAnswer,
    serverTime: Date.now(),
    updatedAt: state.updatedAt,
  };
}

export function addPlayer(
  state: GameState,
  player: Player,
): GameState {
  return {
    ...state,
    players: {
      ...state.players,
      [player.id]: player,
    },
  };
}

export function startNextQuestion(state: GameState): GameState {
  const nextIndex = state.questionIndex + 1;

  if (nextIndex >= questions.length) {
    return {
      ...state,
      phase: "finished",
      questionIndex: questions.length - 1,
      questionStartedAt: null,
      showAnswer: true,
    };
  }

  const q = getQuestion(nextIndex)!;
  return {
    ...state,
    phase: "question",
    questionIndex: nextIndex,
    questionStartedAt: Date.now(),
    timeLimit: getTimeLimit(q),
    showAnswer: false,
  };
}

export function revealAnswer(state: GameState): GameState {
  if (state.phase !== "question" && state.phase !== "reveal") {
    return state;
  }
  return {
    ...state,
    phase: "reveal",
    showAnswer: true,
  };
}

export function adjustTeamScore(
  state: GameState,
  teamId: string,
  delta: number,
): GameState {
  return {
    ...state,
    teams: state.teams.map((t) =>
      t.id === teamId ? { ...t, score: Math.max(0, t.score + delta) } : t,
    ),
  };
}

export function applyAnswerPoints(
  state: GameState,
  teamId: string,
  points: number,
): GameState {
  return {
    ...state,
    teams: state.teams.map((t) =>
      t.id === teamId ? { ...t, score: t.score + points } : t,
    ),
  };
}

export function setPhase(state: GameState, phase: GamePhase): GameState {
  return { ...state, phase };
}

export function sortedTeams(teams: Team[]): Team[] {
  return [...teams].sort((a, b) => b.score - a.score);
}
