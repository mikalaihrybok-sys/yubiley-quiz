import { NextRequest, NextResponse } from "next/server";
import { toPublicState } from "@/lib/game";
import { loadGame } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const playerId = req.nextUrl.searchParams.get("playerId");
  const state = await loadGame();
  const etag = `W/"${state.updatedAt}"`;
  const ifNoneMatch = req.headers.get("if-none-match");

  // На слабом интернете экономим трафик: без изменений отдаём 304
  if (ifNoneMatch === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "no-store",
      },
    });
  }

  const payload = toPublicState(state, playerId);
  return NextResponse.json(payload, {
    headers: {
      ETag: etag,
      "Cache-Control": "no-store",
    },
  });
}
