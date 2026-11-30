import { NextResponse } from "next/server";
import { z } from "zod";
import { contentTypes, createContentItem } from "@/lib/content-store";
import { hasPostSession } from "@/lib/post-auth";

const optionalUrl = z.union([z.string().trim().url(), z.literal("")]).optional().transform((value) => value || undefined);
const imageRef = z.string().trim().min(1).refine(
  (value) => value.startsWith("/") || z.string().url().safeParse(value).success,
  { message: "Invalid image URL." }
);
const itemSchema = z.object({
  type: z.enum(contentTypes),
  status: z.enum(["draft", "published"]),
  title: z.string().trim().min(2).max(160),
  excerpt: z.string().trim().max(500).optional(),
  body: z.string().trim().max(20_000).optional(),
  externalUrl: optionalUrl,
  imageUrls: z.array(imageRef).max(8).optional().default([]),
  metadata: z
    .object({
      repositoryUrl: optionalUrl,
      demoUrl: optionalUrl,
    })
    .passthrough()
    .optional(),
});

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export async function POST(request: Request) {
  if (!(await hasPostSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = itemSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the form fields.", details: parsed.error.flatten() }, { status: 400 });

  try {
    const item = parsed.data;
    if ((item.type === "project" || item.type === "event") && item.imageUrls.length === 0) return NextResponse.json({ error: "Upload at least one image." }, { status: 400 });
    if (item.type === "video" && item.imageUrls.length === 0) return NextResponse.json({ error: "Fetch the YouTube video details before saving." }, { status: 400 });
    const created = await createContentItem({ ...item, slug: `${slugify(item.title)}-${Date.now().toString(36)}` });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("Unable to create content item", error);
    return NextResponse.json({ error: "Unable to save this item. Check the Neon configuration." }, { status: 500 });
  }
}
