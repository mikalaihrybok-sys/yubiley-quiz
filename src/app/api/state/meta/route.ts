import { NextRequest, NextResponse } from "next/server";
import { loadGame } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const state = await loadGame();
  const etag = `W/"${state.updatedAt}"`;
  const ifNoneMatch = req.headers.get("if-none-match");

  if (ifNoneMatch === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    { updatedAt: state.updatedAt },
    {
      headers: {
        ETag: etag,
        "Cache-Control": "no-store",
      },
    },
  );
}
