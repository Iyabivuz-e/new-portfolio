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
);

create index if not exists content_items_type_status_idx on content_items (type, status, published_at desc);

create table if not exists uploaded_images (
  id text primary key default gen_random_uuid()::text,
  filename text not null,
  content_type text not null,
  data_base64 text not null,
  created_at timestamptz not null default now()
);

-- If you created the table before multi-image support, run this once in Neon:
-- alter table content_items add column if not exists image_urls jsonb not null default '[]'::jsonb;
