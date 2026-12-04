import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const HOST_SESSION_COOKIE = "host_session";

function getSessionSecret(): string {
  return process.env.HOST_SESSION_SECRET || "dev-insecure-host-session-secret-change-me";
}

export function getHostSessionTtlSeconds(): number {
  const raw = Number(process.env.HOST_SESSION_TTL_HOURS ?? 12);
  const hours = Number.isFinite(raw) && raw > 0 ? raw : 12;
  return Math.round(hours * 60 * 60);
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

export function createHostSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + getHostSessionTtlSeconds();
  const nonce = randomBytes(16).toString("base64url");
  const payload = `${exp}.${nonce}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyHostSessionToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [expRaw, nonce, sig] = parts;
  const exp = Number(expRaw);
  if (!Number.isFinite(exp)) return false;
  if (exp < Math.floor(Date.now() / 1000)) return false;
  if (!nonce || !sig) return false;

  const payload = `${expRaw}.${nonce}`;
  const expectedSig = signPayload(payload);
  const expectedBuf = Buffer.from(expectedSig);
  const actualBuf = Buffer.from(sig);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}
