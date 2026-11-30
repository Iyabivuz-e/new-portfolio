import { createHmac, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const sessionCookie = "portfolio_post_session";
const sessionLifetimeSeconds = 60 * 60 * 12;

function sessionSecret() {
  const secret = process.env.POST_SESSION_SECRET;
  if (!secret) throw new Error("POST_SESSION_SECRET is not configured.");
  return secret;
}

function signature(value: string) {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

export function createPostSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + sessionLifetimeSeconds })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function verifyPostSession(token?: string) {
  if (!token) return false;
  const [payload, receivedSignature] = token.split(".");
  if (!payload || !receivedSignature) return false;
  const expectedSignature = signature(payload);
  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(Buffer.from(receivedSignature), Buffer.from(expectedSignature))) return false;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function hasPostSession() {
  return verifyPostSession(cookies().get(sessionCookie)?.value);
}

export function postSessionCookie(value: string) {
  return { name: sessionCookie, value, httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: sessionLifetimeSeconds };
}

export function clearPostSessionCookie() {
  return { name: sessionCookie, value: "", httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 };
}

export function verifyPostPassword(password: string) {
  const stored = process.env.POST_ADMIN_PASSWORD_HASH;
  if (!stored) throw new Error("POST_ADMIN_PASSWORD_HASH is not configured.");
  const [salt, expectedHash] = stored.split(":");
  if (!salt || !expectedHash) return false;
  const actualHash = scryptSync(password, salt, 64).toString("hex");
  return actualHash.length === expectedHash.length && timingSafeEqual(Buffer.from(actualHash, "hex"), Buffer.from(expectedHash, "hex"));
}
