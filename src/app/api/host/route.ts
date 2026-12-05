import { NextRequest, NextResponse } from "next/server";
import {
  adjustTeamScore,
  createInitialState,
  goToNextRound,
  revealAnswer,
  setPhase,
  setPlayerTeam,
  startNextQuestion,
  startRound,
  toPublicState,
} from "@/lib/game";
import { HOST_SESSION_COOKIE, verifyHostSessionToken } from "@/lib/host-session";
import { loadGame, saveGame } from "@/lib/redis";
import type { GamePhase, HostAction } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(HOST_SESSION_COOKIE)?.value;
    if (!verifyHostSessionToken(token)) {
      return NextResponse.json({ error: "Сессия ведущего истекла" }, { status: 401 });
    }

    const body = await req.json();
    const action = body.action as HostAction["action"];
    let state = await loadGame();

    switch (action) {
      case "next": {
        state = startNextQuestion(state);
        break;
      }
      case "nextRound": {
        state = goToNextRound(state);
        break;
      }
      case "startRound": {
        state = startRound(state);
        break;
      }
      case "reveal": {
        state = revealAnswer(state);
        break;
      }
      case "reset": {
        state = createInitialState();
        break;
      }
      case "adjustScore": {
        const teamId = String(body.teamId ?? "");
        const delta = Number(body.delta ?? 0);
        if (!teamId || !Number.isFinite(delta)) {
          return NextResponse.json({ error: "Некорректные баллы" }, { status: 400 });
        }
        state = adjustTeamScore(state, teamId, delta);
        break;
      }
      case "setPlayerTeam": {
        const playerId = String(body.playerId ?? "");
        const teamId = String(body.teamId ?? "");
        if (!playerId || !teamId) {
          return NextResponse.json({ error: "Некорректная команда" }, { status: 400 });
        }
        if (!state.players[playerId]) {
          return NextResponse.json({ error: "Игрок не найден" }, { status: 404 });
        }
        if (!state.teams.some((t) => t.id === teamId)) {
          return NextResponse.json({ error: "Команда не найдена" }, { status: 400 });
        }
        state = setPlayerTeam(state, playerId, teamId);
        break;
      }
      case "setPhase": {
        const phase = body.phase as GamePhase;
        if (!["lobby", "round", "question", "reveal", "finished"].includes(phase)) {
          return NextResponse.json({ error: "Неверная фаза" }, { status: 400 });
        }
        state = setPhase(state, phase);
        break;
      }
      default:
        return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
    }

    await saveGame(state);
    return NextResponse.json({ state: toPublicState(state) });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
