# Private portfolio publishing

## Setup

1. Create a Neon project and copy its pooled connection string into `NEON_DATABASE_URL`.
2. Run the SQL in `db/neon-schema.sql` using the Neon SQL Editor. If you ran an earlier version, also run the commented `alter table` line at the end to add multi-image support.
3. Choose an administrator password, then generate a hash locally:

   ```sh
   node scripts/create-post-password-hash.mjs 'choose-a-long-password'
   ```

4. Set these private environment variables locally and in your deployment provider:

   ```text
   NEON_DATABASE_URL=postgresql://...
   POST_ADMIN_PASSWORD_HASH=salt:hash-output-from-the-script
   POST_SESSION_SECRET=a-long-random-value-at-least-32-characters
   BLOB_READ_WRITE_TOKEN=vercel-blob-read-write-token
   OPENAI_API_KEY=optional-but-recommended-for-AI-video-descriptions
   ```

5. Visit `/post`, sign in, and save a draft.

Do not commit `.env.local`, database URLs, password hashes, or session secrets. The project `.gitignore` already excludes them.

## Current scope

Blog, event, and project forms require at least one image and accept up to eight. They upload every file to Vercel Blob; Neon stores the ordered gallery URLs alongside the content record. Published blogs and events render as responsive two-column grids (one column on phones), with the lead image and a gallery count. Video forms accept a YouTube link only, then retrieve the title and thumbnail automatically. When `OPENAI_API_KEY` is set, they also create an AI-written description; otherwise a concise fallback description is generated.




""""""""" NEONNNNDB """""""""
Set up this app on Neon.
1. `npm i -g neon@latest`. If that fails, use `npx neon@latest` in place of `neon`.
   If a neon command opens a browser sign-in, tell me to finish it there. If that times out or fails, ask me to run `neon login`, then retry.
2. In the project root:
   neon init -y --org-id org-wild-mountain-04383363 --project-id long-forest-05005739 --branch production --services postgres
3. `neon deploy`. It provisions the services in neon.ts and pulls their env vars into `.env.local` (or `.env` if it exists).
4. Wire each service into the app's code using those env vars. Consult the installed Neon agent skills for best practices, e.g., what database driver to use given the app architecture and hosting runtime.
5. Prove it works: `npm run build` must pass, then start the app, each wired service must be tested to prove it works end to end.
6. Report what changed, the command output that proves step 5, and anything that failed.
