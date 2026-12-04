import { NextRequest, NextResponse } from "next/server";
import { verifyHostPin } from "@/lib/host-auth";
import {
  createHostSessionToken,
  getHostSessionTtlSeconds,
  HOST_SESSION_COOKIE,
} from "@/lib/host-session";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = await rateLimit(`rl:host-login:${ip}`, 10, 60);
    if (!limit.ok) {
      return NextResponse.json(
        { error: `Слишком много попыток. Повторите через ${limit.retryAfterSec} сек.` },
        {
          status: 429,
          headers: {
            "Retry-After": String(limit.retryAfterSec),
          },
        },
      );
    }

    const body = await req.json();
    const pin = String(body.pin ?? "");
    if (!verifyHostPin(pin)) {
      return NextResponse.json({ error: "Неверный PIN" }, { status: 401 });
    }

    const ttlSec = getHostSessionTtlSeconds();
    const token = createHostSessionToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set({
      name: HOST_SESSION_COOKIE,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ttlSec,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
