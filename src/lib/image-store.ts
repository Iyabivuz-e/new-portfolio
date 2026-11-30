import { getDb } from "@/lib/db";

let ensureTablePromise: Promise<void> | null = null;

async function ensureImagesTable() {
  if (!ensureTablePromise) {
    ensureTablePromise = (async () => {
      const sql = getDb();
      try {
        await sql`
          create table if not exists uploaded_images (
            id text primary key default gen_random_uuid()::text,
            filename text not null,
            content_type text not null,
            data_base64 text not null,
            created_at timestamptz not null default now()
          )
        `;
      } catch (error) {
        // Ignore concurrent CREATE TABLE race conditions (23505 / 42P07)
        const code = typeof error === "object" && error !== null && "code" in error ? (error as { code?: string }).code : undefined;
        if (code !== "23505" && code !== "42P07") {
          ensureTablePromise = null;
          throw error;
        }
      }
    })();
  }
  return ensureTablePromise;
}

export async function saveImageToDb(input: {
  filename: string;
  contentType: string;
  dataBase64: string;
}): Promise<string> {
  await ensureImagesTable();
  const sql = getDb();
  const [row] = await sql`
    insert into uploaded_images (filename, content_type, data_base64)
    values (${input.filename}, ${input.contentType}, ${input.dataBase64})
    returning id
  `;
  return String(row.id);
}

export async function getImageFromDb(id: string): Promise<{
  filename: string;
  contentType: string;
  dataBase64: string;
} | null> {
  if (!process.env.NEON_DATABASE_URL) return null;
  await ensureImagesTable();
  const sql = getDb();
  const [row] = await sql`
    select filename, content_type, data_base64
    from uploaded_images
    where id = ${id}
    limit 1
  `;
  if (!row) return null;
  return {
    filename: String(row.filename),
    contentType: String(row.content_type),
    dataBase64: String(row.data_base64),
  };
}
