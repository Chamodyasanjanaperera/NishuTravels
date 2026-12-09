import crypto from "node:crypto";
import {cookies} from "next/headers";

export const ADMIN_COOKIE_NAME = "nishu_admin_session";

function getAdminSecret(): string {
  return process.env.ADMIN_SECRET?.trim() ?? "";
}

export function isAdminConfigured(): boolean {
  return getAdminSecret().length >= 4;
}

function expectedToken(secret: string): string {
  return crypto.createHmac("sha256", secret).update("nishu-travels-admin-session-v1").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminPassword(password: string): boolean {
  const secret = getAdminSecret();
  if (!secret || !password) return false;
  return safeEqual(password.trim(), secret);
}

export function createSessionToken(): string {
  const secret = getAdminSecret();
  if (!secret) throw new Error("ADMIN_SECRET is not configured.");
  return expectedToken(secret);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const secret = getAdminSecret();
  if (!secret) return false;
  const store = await cookies();
  const cookieVal = store.get(ADMIN_COOKIE_NAME)?.value ?? "";
  if (!cookieVal) return false;
  return safeEqual(cookieVal, expectedToken(secret));
}
