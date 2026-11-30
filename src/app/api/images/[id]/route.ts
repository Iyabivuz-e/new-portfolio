import { NextResponse } from "next/server";
import { getImageFromDb } from "@/lib/image-store";
import { convertHeicToJpeg, isHeicBuffer, isHeicImage } from "@/lib/heic";

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  try {
    const image = await getImageFromDb(context.params.id);
    if (!image) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    let bytes: Buffer = Buffer.from(image.dataBase64, "base64");
    let contentType = image.contentType;

    if (isHeicImage(contentType, image.filename) || isHeicBuffer(bytes)) {
      bytes = await convertHeicToJpeg(bytes);
      contentType = "image/jpeg";
    }

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (error) {
    console.error("Unable to serve image", error);
    return NextResponse.json({ error: "Unable to load image." }, { status: 500 });
  }
}
