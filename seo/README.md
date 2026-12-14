# SEO (`seo/`)

All SEO code lives here, completely outside `src/`:

- `config.ts` — Canonical `SITE_URL`, default title, description, and keywords.
- `metadata.ts` — `rootMetadata`, `rootViewport`, and `buildPageMetadata()`.
- `structured-data.ts` — Schema.org JSON-LD builders (`Person`, `WebSite`, and project `ItemList`).
- `index.ts` — Barrel export (`import { ... } from "@seo"`).

Static crawler and share assets are served directly from `public/`:
- `public/robots.txt`
- `public/sitemap.xml`
- `public/manifest.webmanifest`
- `public/opengraph-image.png`
