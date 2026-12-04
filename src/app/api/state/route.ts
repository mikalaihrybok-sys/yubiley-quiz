import { NextRequest, NextResponse } from "next/server";
import { toPublicState } from "@/lib/game";
import { loadGame } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const playerId = req.nextUrl.searchParams.get("playerId");
  const state = await loadGame();
  const payload = toPublicState(state, playerId);
  return NextResponse.json(payload, {
    headers: {
      ETag: `W/"${payload.updatedAt}"`,
      "Cache-Control": "no-store",
    },
  });
}
