import { timingSafeEqual } from "node:crypto";

export function verifyHostPin(pin: string | null | undefined): boolean {
  const expected = process.env.HOST_PIN || "1234";
  if (!pin) return false;

  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(pin);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}
