import { NextResponse } from "next/server";
import { hasPostSession } from "@/lib/post-auth";

const youtubeId = (rawUrl: string) => {
  try {
    const url = new URL(rawUrl);
    if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname)) {
      if (url.pathname === "/watch") return url.searchParams.get("v");
      const [kind, id] = url.pathname.split("/").filter(Boolean);
      return ["shorts", "embed", "live"].includes(kind) ? id ?? null : null;
    }
    if (url.hostname === "youtu.be") return url.pathname.slice(1) || null;
  } catch { /* invalid URL */ }
  return null;
};

async function createDescription(title: string, author: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return `Watch “${title}” by ${author} on YouTube.`;
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OPENAI_VIDEO_DESCRIPTION_MODEL ?? "gpt-4.1-mini", input: `Write a concise, engaging portfolio video description (maximum 45 words) from this title and creator. Do not invent details. Title: ${title}. Creator: ${author}.` }),
  });
  if (!response.ok) return `Watch “${title}” by ${author} on YouTube.`;
  const data = await response.json() as { output_text?: string };
  return data.output_text?.trim() || `Watch “${title}” by ${author} on YouTube.`;
}

export async function POST(request: Request) {
  if (!(await hasPostSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { url } = await request.json().catch(() => ({}));
  if (typeof url !== "string") return NextResponse.json({ error: "A YouTube watch link is required." }, { status: 400 });
  const videoId = youtubeId(url);
  if (!videoId) return NextResponse.json({ error: "Use a valid YouTube watch, short, or youtu.be link." }, { status: 400 });

  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
  const response = await fetch(oembedUrl, { next: { revalidate: 0 } });
  if (!response.ok) return NextResponse.json({ error: "YouTube could not find a public video at this link." }, { status: 422 });
  const data = await response.json() as { title?: string; author_name?: string };
  if (!data.title || !data.author_name) return NextResponse.json({ error: "YouTube did not return usable video details." }, { status: 422 });
  return NextResponse.json({ title: data.title, description: await createDescription(data.title, data.author_name), thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` });
}
