import { NextRequest, NextResponse } from "next/server";
import { applyAnswerPoints, revealAnswer, toPublicState } from "@/lib/game";
import {
  calculatePoints,
  getQuestion,
  getTimeLimit,
  isAnswerCorrect,
} from "@/lib/questions";
import { loadGame, saveGame } from "@/lib/redis";
import type { AnswerRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const playerId = String(body.playerId ?? "");
    const answer = body.answer as string | number | boolean;

    if (!playerId) {
      return NextResponse.json({ error: "Нет игрока" }, { status: 400 });
    }
    if (answer === undefined || answer === null || answer === "") {
      return NextResponse.json({ error: "Нет ответа" }, { status: 400 });
    }

    let state = await loadGame();
    const player = state.players[playerId];
    if (!player) {
      return NextResponse.json({ error: "Игрок не найден" }, { status: 404 });
    }

    if (state.phase !== "question" || state.showAnswer) {
      return NextResponse.json(
        { error: "Сейчас нельзя отвечать" },
        { status: 400 },
      );
    }

    const qIndex = state.questionIndex;
    const question = getQuestion(qIndex);
    if (!question || !state.questionStartedAt) {
      return NextResponse.json({ error: "Нет активного вопроса" }, { status: 400 });
    }

    const answerKey = `${qIndex}:${playerId}`;
    if (state.answers[answerKey]) {
      return NextResponse.json(
        { error: "Вы уже ответили", alreadyAnswered: true },
        { status: 409 },
      );
    }

    const now = Date.now();
    const timeLimit = getTimeLimit(question);
    const timeMs = Math.max(0, now - state.questionStartedAt);
    const expired =
      timeLimit > 0 && timeMs > timeLimit * 1000 + 1500;

    if (expired) {
      return NextResponse.json({ error: "Время вышло" }, { status: 400 });
    }

    const correct = isAnswerCorrect(question, answer);
    const points = correct
      ? calculatePoints(question.points, timeMs, timeLimit)
      : 0;

    const record: AnswerRecord = {
      playerId,
      teamId: player.teamId,
      answer,
      correct,
      points,
      answeredAt: now,
      timeMs,
    };

    state = {
      ...state,
      answers: { ...state.answers, [answerKey]: record },
    };

    if (correct && points > 0) {
      state = applyAnswerPoints(state, player.teamId, points);
    }

    // Когда ответили все — автоматически показываем правильный ответ
    const playerCount = Object.keys(state.players).length;
    const answersCount = Object.keys(state.answers).filter((k) =>
      k.startsWith(`${qIndex}:`),
    ).length;
    if (playerCount > 0 && answersCount >= playerCount) {
      state = revealAnswer(state);
    }

    await saveGame(state);

    return NextResponse.json({
      result: record,
      state: toPublicState(state, playerId),
    });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
