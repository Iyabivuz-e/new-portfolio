import { NextResponse } from "next/server";
import { z } from "zod";
import {
  contentTypes,
  deleteContentItem,
  updateContentItem,
} from "@/lib/content-store";
import { blogSources, estimateReadTimeMinutes } from "@/lib/blog-meta";
import { hasPostSession } from "@/lib/post-auth";

const optionalUrl = z
  .union([z.string().trim().url(), z.literal("")])
  .optional()
  .transform((value) => (value === undefined ? undefined : value || null));

const imageRef = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) => value.startsWith("/") || z.string().url().safeParse(value).success,
    { message: "Invalid image URL." }
  );

const patchSchema = z.object({
  type: z.enum(contentTypes).optional(),
  status: z.enum(["draft", "published"]).optional(),
  title: z.string().trim().min(2).max(160).optional(),
  excerpt: z.string().trim().max(500).nullable().optional(),
  body: z.string().trim().max(20_000).nullable().optional(),
  externalUrl: optionalUrl,
  imageUrls: z.array(imageRef).max(8).optional(),
  metadata: z
    .object({
      repositoryUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
      demoUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
      source: z.enum(blogSources).optional(),
      readTimeMinutes: z.number().int().min(1).max(240).optional(),
    })
    .passthrough()
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  if (!(await hasPostSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const data = parsed.data;
    const isBlogEdit = data.type === "blog";
    let metadata = data.metadata;
    let externalUrl = data.externalUrl;

    if (isBlogEdit && data.body !== undefined) {
      const source = data.metadata?.source ?? (data.externalUrl ? "other" : "internal");
      if (source !== "internal" && !data.externalUrl) {
        return NextResponse.json(
          { error: "Provide the external article URL for this destination." },
          { status: 400 }
        );
      }
      if (source === "internal" && !data.body?.trim()) {
        return NextResponse.json(
          { error: "Write your article body before saving an internal post." },
          { status: 400 }
        );
      }
      const readTime = estimateReadTimeMinutes(data.body ?? "");
      metadata = {
        ...data.metadata,
        source,
        ...(readTime > 0 ? { readTimeMinutes: readTime } : {}),
      };
      if (source === "internal") {
        externalUrl = null;
      }
    }

    const updated = await updateContentItem(context.params.id, {
      ...data,
      externalUrl,
      metadata,
    });
    if (!updated) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("Unable to update content item", error);
    return NextResponse.json(
      { error: "Unable to update this item." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  if (!(await hasPostSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const deleted = await deleteContentItem(context.params.id);
    if (!deleted) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Unable to delete content item", error);
    return NextResponse.json(
      { error: "Unable to delete this item." },
      { status: 500 }
    );
  }
}
