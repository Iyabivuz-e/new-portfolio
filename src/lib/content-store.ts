import { unstable_noStore as noStore } from "next/cache";
import { getDb } from "@/lib/db";

export const contentTypes = ["project", "video", "blog", "event"] as const;
export type ContentType = (typeof contentTypes)[number];
export type ContentStatus = "draft" | "published";

let ensureContentTablePromise: Promise<void> | null = null;

async function ensureContentTable() {
  if (!ensureContentTablePromise) {
    ensureContentTablePromise = (async () => {
      const sql = getDb();
      try {
        await sql`
          create table if not exists content_items (
            id text primary key default gen_random_uuid()::text,
            type text not null check (type in ('project', 'video', 'blog', 'event')),
            status text not null default 'draft' check (status in ('draft', 'published')),
            title text not null,
            slug text not null unique,
            excerpt text,
            body text,
            external_url text,
            image_url text,
            image_urls jsonb not null default '[]'::jsonb,
            metadata jsonb not null default '{}'::jsonb,
            published_at timestamptz,
            created_at timestamptz not null default now(),
            updated_at timestamptz not null default now()
          )
        `;
        await sql`
          alter table content_items
          add column if not exists image_urls jsonb not null default '[]'::jsonb
        `;
      } catch (error) {
        const code = typeof error === "object" && error !== null && "code" in error ? (error as { code?: string }).code : undefined;
        if (code !== "23505" && code !== "42P07") {
          ensureContentTablePromise = null;
          throw error;
        }
      }
    })();
  }
  return ensureContentTablePromise;
}

export type NewContentItem = {
  type: ContentType;
  status: ContentStatus;
  title: string;
  slug: string;
  excerpt?: string;
  body?: string;
  externalUrl?: string;
  imageUrls?: string[];
  metadata?: Record<string, unknown>;
};

export async function createContentItem(item: NewContentItem) {
  await ensureContentTable();
  const sql = getDb();
  const [created] = await sql`
    insert into content_items (type, status, title, slug, excerpt, body, external_url, image_url, image_urls, metadata, published_at)
    values (${item.type}, ${item.status}, ${item.title}, ${item.slug}, ${item.excerpt ?? null}, ${item.body ?? null}, ${item.externalUrl ?? null}, ${item.imageUrls?.[0] ?? null}, ${JSON.stringify(item.imageUrls ?? [])}::jsonb, ${JSON.stringify(item.metadata ?? {})}::jsonb, ${item.status === "published" ? new Date().toISOString() : null})
    returning id, type, status, title, slug, created_at
  `;
  return created;
}

export type PublishedContentItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string | null;
  externalUrl: string | null;
  imageUrls: string[];
  metadata: Record<string, unknown>;
  publishedAt: string | null;
};

const parseImages = (value: unknown, fallback: unknown) => {
  if (Array.isArray(value) && value.every((image) => typeof image === "string")) return value;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed) && parsed.every((image) => typeof image === "string")) return parsed;
    } catch { /* use legacy fallback */ }
  }
  return typeof fallback === "string" ? [fallback] : [];
};

const formatDate = (value: unknown) => {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  return null;
};

function mapPublishedRow(row: Record<string, unknown>): PublishedContentItem {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    excerpt: typeof row.excerpt === "string" ? row.excerpt : null,
    body: typeof row.body === "string" ? row.body : null,
    externalUrl: typeof row.external_url === "string" ? row.external_url : null,
    imageUrls: parseImages(row.image_urls, row.image_url),
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
    publishedAt: formatDate(row.published_at),
  };
}

export async function getPublishedContent(type: ContentType): Promise<PublishedContentItem[]> {
  noStore();
  if (!process.env.NEON_DATABASE_URL) return [];
  try {
    await ensureContentTable();
    const sql = getDb();
    const rows = await sql`select id, slug, title, excerpt, body, external_url, image_url, image_urls, metadata, published_at from content_items where type = ${type} and status = 'published' order by published_at desc`;
    return rows.map((row) => mapPublishedRow(row as Record<string, unknown>));
  } catch (error) {
    console.error(`Unable to load published ${type} content`, error);
    return [];
  }
}

export async function getPublishedContentBySlug(
  type: ContentType,
  slug: string
): Promise<PublishedContentItem | null> {
  noStore();
  if (!process.env.NEON_DATABASE_URL) return null;
  try {
    await ensureContentTable();
    const sql = getDb();
    const [row] = await sql`
      select id, slug, title, excerpt, body, external_url, image_url, image_urls, metadata, published_at
      from content_items
      where type = ${type} and status = 'published' and (slug = ${slug} or id = ${slug})
      limit 1
    `;
    return row ? mapPublishedRow(row as Record<string, unknown>) : null;
  } catch (error) {
    console.error(`Unable to load published ${type} item for slug "${slug}"`, error);
    return null;
  }
}

export type ManagedContentItem = PublishedContentItem & {
  type: ContentType;
  status: ContentStatus;
  createdAt: string | null;
  updatedAt: string | null;
};

function mapManagedRow(row: Record<string, unknown>): ManagedContentItem {
  return {
    ...mapPublishedRow(row),
    type: String(row.type) as ContentType,
    status: String(row.status) as ContentStatus,
    createdAt: formatDate(row.created_at),
    updatedAt: formatDate(row.updated_at),
  };
}

export async function getAllContentItems(type?: ContentType): Promise<ManagedContentItem[]> {
  noStore();
  if (!process.env.NEON_DATABASE_URL) return [];
  await ensureContentTable();
  const sql = getDb();
  const rows = type
    ? await sql`
        select id, type, status, slug, title, excerpt, body, external_url, image_url, image_urls, metadata, published_at, created_at, updated_at
        from content_items
        where type = ${type}
        order by updated_at desc, created_at desc
      `
    : await sql`
        select id, type, status, slug, title, excerpt, body, external_url, image_url, image_urls, metadata, published_at, created_at, updated_at
        from content_items
        order by updated_at desc, created_at desc
      `;
  return rows.map((row) => mapManagedRow(row as Record<string, unknown>));
}

export type UpdateContentItemInput = {
  type?: ContentType;
  status?: ContentStatus;
  title?: string;
  excerpt?: string | null;
  body?: string | null;
  externalUrl?: string | null;
  imageUrls?: string[];
  metadata?: Record<string, unknown>;
};

export async function updateContentItem(
  id: string,
  updates: UpdateContentItemInput
): Promise<ManagedContentItem | null> {
  await ensureContentTable();
  const sql = getDb();
  const [existing] = await sql`
    select id, type, status, slug, title, excerpt, body, external_url, image_url, image_urls, metadata, published_at, created_at, updated_at
    from content_items
    where id = ${id}
    limit 1
  `;
  if (!existing) return null;

  const current = mapManagedRow(existing as Record<string, unknown>);
  const nextType = updates.type ?? current.type;
  const nextStatus = updates.status ?? current.status;
  const nextTitle = updates.title ?? current.title;
  const nextExcerpt = updates.excerpt !== undefined ? updates.excerpt : current.excerpt;
  const nextBody = updates.body !== undefined ? updates.body : current.body;
  const nextExternalUrl =
    updates.externalUrl !== undefined ? updates.externalUrl : current.externalUrl;
  const nextImageUrls = updates.imageUrls ?? current.imageUrls;
  const nextMetadata = updates.metadata ?? current.metadata;
  const nextPublishedAt =
    nextStatus === "published" ? (current.publishedAt ?? new Date().toISOString()) : null;

  const [updated] = await sql`
    update content_items
    set
      type = ${nextType},
      status = ${nextStatus},
      title = ${nextTitle},
      excerpt = ${nextExcerpt},
      body = ${nextBody},
      external_url = ${nextExternalUrl},
      image_url = ${nextImageUrls[0] ?? null},
      image_urls = ${JSON.stringify(nextImageUrls)}::jsonb,
      metadata = ${JSON.stringify(nextMetadata)}::jsonb,
      published_at = ${nextPublishedAt},
      updated_at = now()
    where id = ${id}
    returning id, type, status, slug, title, excerpt, body, external_url, image_url, image_urls, metadata, published_at, created_at, updated_at
  `;
  return updated ? mapManagedRow(updated as Record<string, unknown>) : null;
}

export async function deleteContentItem(id: string): Promise<boolean> {
  await ensureContentTable();
  const sql = getDb();
  const rows = await sql`delete from content_items where id = ${id} returning id`;
  return rows.length > 0;
}
