import { NextResponse } from "next/server";
import { hasPostSession } from "@/lib/post-auth";
import { saveImageToDb } from "@/lib/image-store";
import { convertHeicToJpeg, isHeicImage } from "@/lib/heic";

const maxImageSize = 8 * 1024 * 1024;

export async function POST(request: Request) {
  if (!(await hasPostSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("image");
  const type = formData.get("type");

  if (!(file instanceof File) || typeof type !== "string") {
    return NextResponse.json({ error: "Select an image to upload." }, { status: 400 });
  }
  const isHeic = isHeicImage(file.type, file.name);
  if ((!file.type.startsWith("image/") && !isHeic) || file.size > maxImageSize) {
    return NextResponse.json({ error: "Use an image smaller than 8 MB." }, { status: 400 });
  }

  try {
    let buffer: Buffer = Buffer.from(await file.arrayBuffer());
    let contentType = file.type || "image/jpeg";
    let filename = file.name;

    if (isHeic) {
      buffer = await convertHeicToJpeg(buffer);
      contentType = "image/jpeg";
      filename = filename.replace(/\.(heic|heif)$/i, ".jpg");
    }

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { put } = await import("@vercel/blob");
      const blob = await put(`portfolio/${type}/${filename}`, new Blob([new Uint8Array(buffer)], { type: contentType }), {
        access: "public",
        addRandomSuffix: true,
        contentType,
      });
      return NextResponse.json({ url: blob.url }, { status: 201 });
    }

    if (!process.env.NEON_DATABASE_URL) {
      return NextResponse.json(
        { error: "Unable to upload image. Configure NEON_DATABASE_URL or BLOB_READ_WRITE_TOKEN." },
        { status: 500 }
      );
    }

    const id = await saveImageToDb({
      filename,
      contentType,
      dataBase64: buffer.toString("base64"),
    });
    return NextResponse.json({ url: `/api/images/${id}` }, { status: 201 });
  } catch (error) {
    console.error("Image upload failed", error);
    return NextResponse.json(
      { error: "Unable to upload image. Check your Neon or Blob configuration." },
      { status: 500 }
    );
  }
}
