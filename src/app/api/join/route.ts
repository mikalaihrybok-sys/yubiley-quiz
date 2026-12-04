import { NextRequest, NextResponse } from "next/server";
import { addPlayer, toPublicState } from "@/lib/game";
import { loadGame, saveGame } from "@/lib/redis";
import { TEAMS, type Player } from "@/lib/types";

export const dynamic = "force-dynamic";

function createPlayerId(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim().slice(0, 24);
    const teamId = String(body.teamId ?? "");

    if (!name) {
      return NextResponse.json({ error: "Укажите имя" }, { status: 400 });
    }
    if (!TEAMS.some((t) => t.id === teamId)) {
      return NextResponse.json({ error: "Выберите команду" }, { status: 400 });
    }

    const player: Player = {
      id: createPlayerId(),
      name,
      teamId,
    };

    let state = await loadGame();
    state = addPlayer(state, player);
    await saveGame(state);

    return NextResponse.json({
      player,
      state: toPublicState(state, player.id),
    });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
