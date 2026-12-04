import { NextRequest, NextResponse } from "next/server";
import { HOST_SESSION_COOKIE, verifyHostSessionToken } from "@/lib/host-session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(HOST_SESSION_COOKIE)?.value;
  return NextResponse.json({ authed: verifyHostSessionToken(token) });
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: HOST_SESSION_COOKIE,
    value: "",
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
  return res;
}
