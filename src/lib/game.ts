import { questions, getQuestion, getTimeLimit } from "./questions";
import {
  getNextRoundAfterQuestion,
  getRoundByIndex,
  isLastQuestionInRound,
  nextQuestionStaysInRound,
  rounds,
} from "./rounds";
import type {
  AnswerRecord,
  GamePhase,
  GameState,
  Player,
  PublicGameState,
  PublicQuestion,
  RoundIntroInfo,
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
    roundIntroIndex: null,
    teams: TEAMS.map((t) => ({ ...t, score: 0 })),
    players: {},
    answers: {},
    updatedAt: Date.now(),
  };
}

function toRoundIntro(index: number | null | undefined): RoundIntroInfo | null {
  if (index == null) return null;
  const round = getRoundByIndex(index);
  if (!round) return null;
  return {
    index: round.index,
    total: rounds.length,
    id: round.id,
    name: round.name,
  };
}

export function toPublicQuestion(
  index: number,
  reveal: boolean,
): PublicQuestion | null {
  const q = getQuestion(index);
  if (!q) return null;

  const timeLimit = getTimeLimit(q);
  const pub: PublicQuestion = {
    id: q.id,
    type: q.type,
    text: q.text,
    options: q.options,
    points: q.points,
    timeLimit,
    noTimer: timeLimit === 0 || !!q.noTimer,
    hint: q.hint,
    note: q.note,
    hostNote: q.host,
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

function getControls(state: GameState) {
  // Ведущий может листать без «Показать ответ»
  const inQuestionFlow =
    state.phase === "question" || state.phase === "reveal";
  const atRoundIntro = state.phase === "round" && state.roundIntroIndex != null;
  const canStartRound = atRoundIntro;
  const canNextQuestion =
    inQuestionFlow &&
    state.questionIndex >= 0 &&
    nextQuestionStaysInRound(state.questionIndex);
  const isLastOverall =
    inQuestionFlow &&
    state.questionIndex >= 0 &&
    state.questionIndex >= questions.length - 1;
  const canNextRound =
    state.phase === "lobby"
      ? rounds.length > 0
      : inQuestionFlow &&
        state.questionIndex >= 0 &&
        isLastQuestionInRound(state.questionIndex) &&
        (getNextRoundAfterQuestion(state.questionIndex) != null || isLastOverall);

  return { canNextQuestion, canNextRound, canStartRound, canFinish: isLastOverall };
}

export function toPublicState(
  state: GameState,
  playerId?: string | null,
): PublicGameState {
  const reveal =
    state.showAnswer || state.phase === "reveal" || state.phase === "finished";
  const question =
    state.questionIndex >= 0 &&
    (state.phase === "question" || state.phase === "reveal" || state.phase === "finished")
      ? toPublicQuestion(state.questionIndex, reveal)
      : null;

  let myAnswer: AnswerRecord | null | undefined = undefined;
  if (playerId && state.questionIndex >= 0) {
    const key = `${state.questionIndex}:${playerId}`;
    myAnswer = state.answers[key] ?? null;
  }

  const me = playerId ? state.players[playerId] ?? null : undefined;
  const controls = getControls(state);

  return {
    phase: state.phase,
    questionIndex: state.questionIndex,
    questionStartedAt: state.questionStartedAt,
    timeLimit: state.timeLimit,
    showAnswer: reveal,
    teams: [...state.teams].sort((a, b) => b.score - a.score),
    // Список нужен ведущему для смены команд; для семейной викторины он небольшой
    players: Object.values(state.players).sort((a, b) =>
      a.name.localeCompare(b.name, "ru"),
    ),
    playerCount: Object.keys(state.players).length,
    question,
    answersCount: countAnswersForQuestion(state, state.questionIndex),
    roundIntro: state.phase === "round" ? toRoundIntro(state.roundIntroIndex) : null,
    canNextQuestion: controls.canNextQuestion,
    canNextRound: controls.canNextRound,
    canStartRound: controls.canStartRound,
    canFinish: controls.canFinish,
    myAnswer,
    me,
    serverTime: Date.now(),
    updatedAt: state.updatedAt,
  };
}

export function addPlayer(state: GameState, player: Player): GameState {
  return {
    ...state,
    players: {
      ...state.players,
      [player.id]: player,
    },
  };
}

function startQuestionAt(state: GameState, index: number): GameState {
  const q = getQuestion(index);
  if (!q) {
    return {
      ...state,
      phase: "finished",
      questionStartedAt: null,
      showAnswer: true,
      roundIntroIndex: null,
    };
  }

  return {
    ...state,
    phase: "question",
    questionIndex: index,
    questionStartedAt: Date.now(),
    timeLimit: getTimeLimit(q),
    showAnswer: false,
    roundIntroIndex: null,
  };
}

/** Следующий вопрос только внутри текущего раунда (или старт из round intro). */
export function startNextQuestion(state: GameState): GameState {
  if (state.phase === "round" && state.roundIntroIndex != null) {
    return startRound(state);
  }

  if (state.phase === "finished") return state;

  if (state.phase === "lobby") {
    // Из лобби сначала показываем intro первого раунда
    return beginRoundIntro(state, 0);
  }

  const nextIndex = state.questionIndex + 1;
  if (nextIndex >= questions.length) {
    return {
      ...state,
      phase: "finished",
      questionIndex: Math.max(0, questions.length - 1),
      questionStartedAt: null,
      showAnswer: true,
      roundIntroIndex: null,
    };
  }

  if (state.questionIndex >= 0 && !nextQuestionStaysInRound(state.questionIndex)) {
    // Граница раунда — нужен nextRound, не silent switch
    return state;
  }

  return startQuestionAt(state, nextIndex);
}

export function beginRoundIntro(state: GameState, roundIndex: number): GameState {
  const round = getRoundByIndex(roundIndex);
  if (!round) {
    return {
      ...state,
      phase: "finished",
      questionStartedAt: null,
      showAnswer: true,
      roundIntroIndex: null,
    };
  }

  return {
    ...state,
    phase: "round",
    roundIntroIndex: round.index,
    questionStartedAt: null,
    showAnswer: false,
  };
}

/** Переход к intro следующего раунда (из лобби — к первому). */
export function goToNextRound(state: GameState): GameState {
  if (state.phase === "lobby") {
    return beginRoundIntro(state, 0);
  }

  if (state.questionIndex < 0) {
    return beginRoundIntro(state, 0);
  }

  if (!isLastQuestionInRound(state.questionIndex)) {
    return state;
  }

  const next = getNextRoundAfterQuestion(state.questionIndex);
  if (!next) {
    return {
      ...state,
      phase: "finished",
      questionStartedAt: null,
      showAnswer: true,
      roundIntroIndex: null,
    };
  }

  return beginRoundIntro(state, next.index);
}

export function startRound(state: GameState): GameState {
  const introIndex = state.roundIntroIndex ?? 0;
  const round = getRoundByIndex(introIndex);
  if (!round) {
    return {
      ...state,
      phase: "finished",
      questionStartedAt: null,
      showAnswer: true,
      roundIntroIndex: null,
    };
  }
  return startQuestionAt(state, round.firstQuestionIndex);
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

export function setPlayerTeam(
  state: GameState,
  playerId: string,
  teamId: string,
): GameState {
  const player = state.players[playerId];
  if (!player) return state;
  if (!state.teams.some((t) => t.id === teamId)) return state;
  if (player.teamId === teamId) return state;

  return {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        teamId,
      },
    },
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
