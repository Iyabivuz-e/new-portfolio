export function isHeicImage(contentType: string, filename = ""): boolean {
  const normalizedType = contentType.toLowerCase();
  const normalizedName = filename.toLowerCase();
  return (
    normalizedType === "image/heic" ||
    normalizedType === "image/heif" ||
    normalizedName.endsWith(".heic") ||
    normalizedName.endsWith(".heif")
  );
}

export function isHeicBuffer(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  const ftyp = buffer.subarray(4, 8).toString("ascii");
  if (ftyp !== "ftyp") return false;
  const brand = buffer.subarray(8, 12).toString("ascii").toLowerCase();
  return ["heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs", "mif1", "msf1"].includes(brand);
}

export async function convertHeicToJpeg(input: Buffer): Promise<Buffer> {
  const mod = await import("heic-convert");
  const convert =
    typeof mod.default === "function"
      ? mod.default
      : (mod as unknown as typeof mod.default);
  const output = await convert({
    buffer: input,
    format: "JPEG",
    quality: 0.9,
  });
  return output instanceof ArrayBuffer ? Buffer.from(output) : Buffer.from(output);
}
