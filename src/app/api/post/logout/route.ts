import { NextResponse } from "next/server";
import { clearPostSessionCookie } from "@/lib/post-auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(clearPostSessionCookie());
  return response;
}
