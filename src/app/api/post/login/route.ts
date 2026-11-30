import { NextResponse } from "next/server";
import { createPostSession, postSessionCookie, verifyPostPassword } from "@/lib/post-auth";

const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const current = attempts.get(forwardedFor);
  if (current && current.resetAt > now && current.count >= 5) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });

  const { password } = await request.json().catch(() => ({}));
  if (typeof password !== "string") return NextResponse.json({ error: "Password is required." }, { status: 400 });

  try {
    if (!verifyPostPassword(password)) {
      const count = current && current.resetAt > now ? current.count + 1 : 1;
      attempts.set(forwardedFor, { count, resetAt: now + 15 * 60_000 });
      return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
    }
  } catch {
    return NextResponse.json({ error: "Posting is not configured yet." }, { status: 503 });
  }

  attempts.delete(forwardedFor);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(postSessionCookie(createPostSession()));
  return response;
}
