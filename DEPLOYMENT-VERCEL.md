# Mwanainchi 2.0 — Vercel deployment notes

## Production restored (2 Jan 2027)
- **Outage cause:** `main` was overwritten at 00:49 on 2 Jan by an unrelated root commit ("Resetted page routing") whose build guard still pinned the old Supabase project `scswdqcpflflhqghrzjb`. Every Git-triggered production build failed, so `mwanainchi-butchery-restaurant.vercel.app` returned 500. Because the histories were unrelated, PR #2 could not merge.
- **Fix:** `origin/main` was merged into `v0/production-readiness` with `-s ours` (keeping the verified tree), PR #2 became mergeable, and it was merged to `main` as `49e8729`. Vercel then built production successfully. `/`, `/auth` and the sign-in flow were checked in a browser; an invalid login returns "Incorrect email or password." and "Continue with Google" reaches Google for `cjttlniawtxftmloskhr`.
- **Database sign-in state:** the new production database has 0 accounts (accounts from Lovable Cloud were intentionally not copied). Sign-in and Google OAuth are wired correctly; there is simply no account to sign in with yet. The old owner UUID in `grant_owner_admin()` does not exist in this project, so admin access must be granted explicitly once.
- **Creating the owner account without waiting on email (Supabase dashboard, owner action):**
  1. Open <https://supabase.com/dashboard/project/cjttlniawtxftmloskhr/auth/users> → **Add user** → **Create new user**, enter the owner email and a strong password, and tick **Auto Confirm User**. Copy the new user's UUID from the list.
  2. In **SQL Editor**, run: `insert into public.user_roles (user_id, role) values ('<auth-user-uuid>', 'super_admin') on conflict do nothing;`
  3. Sign in at `https://mwanainchi-butchery-restaurant.vercel.app/auth` (or `/admin`). `super_admin` satisfies the admin checks and unlocks the **Admins** tab for future grants.
  4. In **Authentication → URL Configuration**, set the Site URL and redirect allowlist to `https://mwanainchi-butchery-restaurant.vercel.app/**` so confirmation and password-reset links return to Vercel.
  5. For customer self-signup, configure custom SMTP (Authentication → Emails → SMTP Settings) or temporarily turn off **Confirm email**; the built-in sender is rate-limited and not production-ready.
- **Custom domain:** `mwanainchi.co.ke` is registered in the Vercel team but is not attached to this project; its DNS still points at Safaricom's host and returns an nginx 500. To use it, add the domain to the project in Vercel and create the DNS records Vercel shows at Safaricom DNS.

## Production readiness (1 Jan 2027)
- **Source of truth is the production Supabase project** `cjttlniawtxftmloskhr` (`https://cjttlniawtxftmloskhr.supabase.co`), confirmed by the owner on 1 Jan 2027 and pinned in `scripts/verify-vercel-database.ts`. This supersedes the earlier `scswdqcpflflhqghrzjb` pin and the Lovable Cloud project `uqqnxcmzathracgkmskt`, which is only the Lovable preview backend. The project must contain the shop's schema and data (products, orders, profiles, storage buckets, RLS policies) before launch.
- **`.env` is no longer tracked.** Local env files and `.env.example` document the five required values. On Vercel, set for **Preview and Production** then redeploy:
  - `SUPABASE_URL` = `https://cjttlniawtxftmloskhr.supabase.co`
  - `VITE_SUPABASE_URL` = `https://cjttlniawtxftmloskhr.supabase.co`
  - `VITE_SUPABASE_PROJECT_ID` = `cjttlniawtxftmloskhr`
  - `SUPABASE_PUBLISHABLE_KEY` = the project's publishable key (`sb_publishable_…`, Supabase → Project Settings → API Keys)
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = the same publishable key
- **Never use a Postgres connection string (`postgresql://postgres:…@db.<ref>.supabase.co:5432/postgres`) in this app.** The browser and server clients use `@supabase/supabase-js` against the HTTPS project origin with the publishable key, so RLS and user sessions apply. A direct Postgres URI would embed a database password in the client if given a `VITE_` prefix, bypasses RLS, and is rejected by the build guard. There is no runtime need for it; if a future migration tool needs one, store it only as a server-only Vercel secret. The password shared in chat on 1 Jan 2027 must be rotated in Supabase → Project Settings → Database.
- **Payments:** checkout now offers only M-Pesa Paybill (confirmed by an admin after the customer submits the code) and cash. Card and automatic M-Pesa prompt options were removed from `checkout.tsx`, the order page promises, marketing copy and the `submitOrder` validation; legacy card/STK orders in `awaiting_payment` show a contact-us note instead of a false promise.
- **AI meal advisor** now uses Vercel AI Gateway through the AI SDK (`openai/gpt-6.3-astra`), authenticating automatically with the Vercel deployment's OIDC token. `LOVABLE_API_KEY` is no longer needed; set `AI_GATEWAY_API_KEY` only for non-Vercel hosts.
- **Assets are self-hosted:** the 28 referenced hosted assets are committed under `public/__l5e/assets-v1/`. Builds verify those local files instead of downloading from `lovable.app`; `bun scripts/prepare-hosted-assets.ts --download` is an explicit maintainer refresh for new Lovable-hosted assets.
- **Response headers:** `vercel.json` adds `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN` and a `Permissions-Policy` that keeps geolocation for rider tracking.
- Verification on this change: `tsc --noEmit` clean, `bun run test` 64 passed. Saving the Vercel variables and redeploying remain owner actions.

## Auth QA on the production database (1 Jan 2027)
- **Signup is blocked by Supabase's built-in email sender.** The project has the email provider enabled with confirmation required (`mailer_autoconfirm: false`) and no custom SMTP. After one signup confirmation email, both the signup form and `POST /auth/v1/signup` returned HTTP 429 (`over_email_send_rate_limit`: "email rate limit exceeded" / "Please wait a minute before requesting another email."). Fresh test addresses were rejected too, so real customer signups will fail until the quota resets. Before launch, configure custom SMTP in Supabase → Authentication → Emails → SMTP Settings (e.g. Resend) and keep email confirmation on; the built-in sender is not production-ready.
- **Database signup wiring is correct.** A real signup request against the new project created an unconfirmed `auth.users` row with one email identity, and the `on_auth_user_created` trigger created the matching `profiles` row plus the default `customer` role. The old automatic admin grant only targets the legacy owner UUID and does not fire for new accounts.
- **Confirmed customer path verified in a browser** (test account confirmed via SQL because email delivery was rate-limited): sign-in at `/auth` reached `/account` with the customer's name; visiting `/admin` while signed in showed "Access denied."
- **Super-admin path verified in a browser:** after granting `admin` + `super_admin`, `/admin` opened `/admin/dashboard` ("Business dashboard"), the **Admins** tab appeared and listed the test account under Admin and Super admin, sign-out returned to the private sign-in page, and the private `/admin` form signed back in to the dashboard.
- **Google sign-in is not configured on this project** (`external.google: false`); only email is enabled. Configure the Google OAuth provider in Supabase before relying on "Continue with Google."
- All QA accounts, roles and profiles were deleted after the tests; `auth.users`, `profiles` and `user_roles` are back to 0 rows.

## Production database provisioned (1 Jan 2027)
- Schema created in `cjttlniawtxftmloskhr` from the repo's Drizzle migrations (tables, triggers, RLS policies, admin functions, 37 policies, private `product-images` bucket) in one transaction; every public table has RLS.
- Catalogue copied from the Lovable Cloud public API with exact row comparison: 22 products, 4 delivery zones, 1 store settings row. Products use bundled image keys; no uploaded-image rows exist.
- Deliberately not copied: Auth accounts (the old 8 users), profiles, roles, rider records, addresses, orders, payments, contact messages and discount codes. The new project starts with 0 users and 0 orders.
- Owner actions still needed:
  1. Rotate the database password shared in chat on 1 Jan 2027 (Supabase → Project Settings → Database).
  2. Create the first account through site sign-up, then grant it a role in Supabase SQL Editor: `insert into public.user_roles (user_id, role) values ('<auth user uuid>', 'super_admin') on conflict do nothing;` The migration's automatic admin grant for a personal email is intentionally stripped for external provisioning.
  3. Supabase → Authentication → URL Configuration: set the Site URL and redirect allowlist to the Vercel production domain (plus any controlled preview domains), e.g. `https://mwanainchi-butchery-restaurant.vercel.app/**`. Configure Google OAuth and email templates if used; none were copied.
  4. Save the five Supabase variables in Vercel for Preview and Production, then redeploy.
- The direct database host `db.cjttlniawtxftmloskhr.supabase.co` is IPv6-only; from this workspace the session pooler `aws-1-eu-west-1.pooler.supabase.com:5432` (user `postgres.cjttlniawtxftmloskhr`) worked. Keep any connection string server-side only, never `VITE_*`.
- Verification after provisioning: the Data API with the project's publishable key returns 22 products, 4 zones, 1 settings row, 0 orders/profiles and denies anonymous `user_roles`; dev preview `/`, `/shop`, `/butchery` and `/auth` render from the new project with no browser errors; `bun run test` 65 passed; `scripts/verify-vercel-database.ts` passes with the new env values.

## Vercel database connection (29 Dec 2026)
- Vercel is pinned to the shop's own Supabase project. **Superseded 1 Jan 2027:** the production project is now `https://cjttlniawtxftmloskhr.supabase.co` (project ID `cjttlniawtxftmloskhr`), not the earlier `scswdqcpflflhqghrzjb`. The Lovable preview keeps using Lovable Cloud.
- `bun run build` now checks the database target before bundling. On Vercel, missing or mismatched settings stop the build instead of silently using the repository's Lovable Cloud defaults.
- In **Vercel → Project → Settings → Environment Variables**, set these for **both Preview and Production**:
  - `SUPABASE_URL` = `https://cjttlniawtxftmloskhr.supabase.co`
  - `VITE_SUPABASE_URL` = the same project origin
  - `VITE_SUPABASE_PROJECT_ID` = `cjttlniawtxftmloskhr`
  - `SUPABASE_PUBLISHABLE_KEY` = the own project's publishable key
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = the same publishable key
- Use the project origin only, without `/rest/v1/`. Do not use a secret/service key for either publishable-key variable, and do not add a database password to Vercel.
- Save the variables and redeploy; existing deployments do not change retroactively. Add the Vercel production and controlled Preview origins to the own project's Auth Site URL/redirect allowlist, including `/auth` and `/reset-password` destinations.
- No Vercel connection or deployment token is available here, so saving those Vercel settings and triggering the redeploy remain user actions.


## Asset-download repair (27 Dec 2026)
- External builds now use `https://mwanainchi-butchery-restaurant.lovable.app` as their default asset source, not the sign-in-protected preview. `LOVABLE_ASSET_ORIGIN`, if set in Vercel, must also point to that public origin (or be removed to use the default).
- The uploaded homepage video and its matching poster are included by the existing asset-packaging step. Keep Output Directory override disabled; `VERCEL=1` selects Nitro's Vercel preset.
- GitHub sync must reach Vercel's connected deployment branch. This change does not swap the live database: set the public/server configuration variables listed below for both Preview and Production to your chosen database, then redeploy.
- A successful local external build is not a confirmed deployment on Vercel. If Vercel still fails, provide its latest build log and exact deployment URL.
- Verification: 51 tests passed; desktop/mobile uploaded-video playback and reduced-motion behavior passed. A clean external build (without Lovable sandbox flags) produced `.vercel/output/config.json` version 3, a server function, and the packaged logo, video and poster after downloading all 18 assets. The existing production URL still returned HTTP 500 during this check; its runtime cause and a fresh deployed version remain unverified.

## Latest check (12 Nov 2026, 21:09 UTC) — code is deployed, backend wiring is not
- **No redeploy was needed.** Vercel already built and deployed the newest commit automatically: GitHub reports commit `406743c` ("Use direct Google sign-in outside Lovable hosting") with the Vercel status `success / Deployment has completed`. The working tree is clean and `main` matches that commit, so there is nothing newer to ship.
- **Verified live on `https://mwanainchi-butchery-restaurant.vercel.app`:** `/`, `/shop`, `/admin` return 200 and `/auth` answers 307 to `/auth?kind=customer` (normal). The header logo loads from its own packaged path (image reads 500x500), product/hero photos load, and no browser page errors were recorded. The signed-in dashboard file served by Vercel contains the **Admins** tab code (`list_admins`, `set_admin_role`, "Grant access", `super_admin`), identical to a fresh local build, so super-admin management is live. The private `/admin` sign-in form rejects a wrong password with the normal message instead of a server failure.
- **The one thing still wrong: Vercel is still pointing at Lovable Cloud, not the user's own database.** The deployed browser bundle contains only `https://uqqnxcmzathracgkmskt.supabase.co` (Lovable Cloud) and no reference to the user's project host. Consequence measured in a browser: "Continue with Google" on the live site is sent to the Cloud project and comes back `{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: missing OAuth secret"}` — Cloud has no Google client ID.
- **The user's own project is ready:** a direct probe of its sign-in endpoint returns 302 to `https://accounts.google.com/o/oauth2/v2/auth?client_id=1060468501214-...apps.googleusercontent.com&redirect_uri=https://<own-project>/auth/v1/callback...`, so the Google provider and its redirect settings saved correctly there. It is simply not the database the live site talks to.
- **Required action (Vercel dashboard, cannot be done from this sandbox — no Vercel token, deploy hook or connector is available here):** in Vercel → Project → Settings → Environment Variables, add for **Production and Preview**, then redeploy: `VITE_SUPABASE_URL` and `SUPABASE_URL` = the user's project origin only (no `/rest/v1/`); `VITE_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_PUBLISHABLE_KEY` = that project's publishable key; `VITE_SUPABASE_PROJECT_ID` = that project's ref. Keep email verification on and add the Vercel origins to the auth redirect allowlist. Until these are set, the live shop keeps reading Lovable Cloud and the Google button keeps failing.
- After that redeploy, re-check in a browser: `/admin` password sign-in, a new customer registration, "Continue with Google" reaching Google, and a refresh staying signed in.

## Earlier check (12 Nov 2026)
- **Account migration completed from the supplied official export:** 8 Auth accounts, 9 identities, 8 profiles, 7 role assignments, 2 rider profiles (1 approved), and 1 delivery assignment imported atomically into previously empty account tables. Original UUIDs, password records, confirmation state, roles and rider decisions compared against the export in SQL without printing private values. Profiles' `updated_at` was refreshed by the existing protection trigger; other exported profile values match. Empty addresses/account-access tables stayed empty. Existing signup triggers remained enabled and were verified after import. No sessions, refresh tokens, one-time tokens, audit logs or provider settings were copied; users must sign in again. No MFA/passkey records existed in this export.
- **Post-import database verification:** administrator sees all 3 existing orders and 8 profiles; sampled customer sees 2 owned orders and only its own profile; rider sees no customer orders and only its own profile. Every copied order now references a restored Auth account. Products/settings/order totals unchanged. Fresh password-form sign-in, recovery emails and Google sign-in against external Auth remain unverified; use existing passwords at Vercel `/admin` or `/auth`, and configure destination email/OAuth/redirect settings if needed. Temporary extracted account files were removed after verification; credentials and account records were never added to the repository.
- **Deployment asset fix:** `bun run build` now downloads every Lovable `.asset.json` reference into matching public paths when `VERCEL=1`, before Vite/Nitro package the site. This preserves the header/footer/menu logo URL on Vercel instead of relying on Lovable's asset proxy. Existing bundled product/hero images and favicon already travel with the repository. Missing downloads fail the deployment instead of silently shipping broken images. Optional `LOVABLE_ASSET_ORIGIN` accepts a credential-free HTTPS origin if the source host changes.
- `vercel.json` pins the install/build commands and disables incorrect SPA framework detection; keep dashboard Output Directory override disabled. No blanket SPA rewrites are used. New commits must reach the branch Vercel watches, then run **Deployments → Redeploy**. No Vercel connection/token/deploy hook is available here, so a production redeploy cannot yet be triggered or verified by the agent.
- **Orders are private, not homepage content.** Copied orders can appear only after an administrator is securely provisioned in the external backend; customer history requires trusted identity mapping. Copying product/order rows does not copy accounts, uploaded storage photos, provider configuration, payment credentials or the AI key. Do not point external Auth at the Cloud accounts or relax order privacy to make historical orders visible.
- **Verification for this asset fix:** 33 deployment/auth/pricing tests passed; current managed build is OK. Actual source logo bytes were downloaded with content type and size validation. Live production `/`, `/shop`, `/butchery`, `/kitchen`, `/auth`, `/admin` return 200 with no browser runtime errors; product/hero photos load but the current deployment still returns 404 for its two logo references. Serving the newly packaged logo in a browser interception test restored both logos at desktop and phone widths; this is a simulation, not a verified new Vercel deployment. GitHub reports Vercel's latest existing deployment successful, so saving these changes should enter the normal connected-branch deployment flow; the new production deployment is not verified during this turn.
- **Completed specific-table transfer:** 20 products, 4 delivery areas, 1 settings row, 3 orders, 4 order items, 9 order events and 3 payments copied to the external project. Original IDs, dates, prices, stocks, totals and statuses verified by bidirectional SQL row comparisons. Source unchanged; no old seed data imported.
- Destination schema/security created from existing application migrations in one atomic transaction. All public tables have RLS, grants and existing policies. Order history trigger was disabled only during historical import and restored before commit; order sequence resumes after MW10003. Public catalogue API returns HTTP 200; public order access is denied. Ownership filtering verified for both original customer IDs and an unrelated identity; authenticated self-promotion remains blocked.
- Live Vercel `/`, `/shop`, `/butchery` and `/kitchen` now return HTTP 200 and render catalogue data, with no browser runtime errors in this check. The header logo appears broken on the live site; it was not part of this data-transfer request and was not changed.
- **Still not copied:** discount-code rows, storage objects and sign-in/provider settings. Auth accounts, profiles, roles, rider applications and assignments were subsequently imported from the supplied export as recorded above; historical order ownership now matches restored accounts. Storage/realtime setup and Google/email provider configuration remain separate. Products currently contain no uploaded-image references, so the copied catalogue uses bundled assets.
- Specific requested tables were exported through the Cloud read tool; a full Cloud export was not needed for this scoped transfer. The CLI source export lacked permissions and was abandoned without changing source permissions.
- The repeatable transfer script is `scripts/transfer-shop-data.ts`; it requires `EXTERNAL_DB_MIGRATION_URL` and a temporary `SHOP_TABLE_EXPORT_PATH`, refuses a nonempty destination, and never stores exported customer records or credentials in the repository. Do not rerun against the populated project.

### Earlier checks before the transfer
- Vercel homepage still returns HTTP 500. The supplied external backend's products lookup returns HTTP 404 / PGRST205: its shop catalogue is not available through the Data API. No database, users, orders or photos have been copied; the working Lovable connection is unchanged.
- A destination connection was subsequently saved through the secure form and tested read-only: connection succeeds and there are no public tables. Secret rotation itself has not been verified. The Cloud export is still needed for transfer.
- `vite.config.ts` now explicitly selects Nitro's `vercel` preset when Vercel supplies `VERCEL=1`, covering Preview and Production while preserving Lovable's managed target.
- Replace the database password and secret API key exposed in chat before migration. Provide replacements only through a secure form; never commit them or use a `VITE_*` prefix for secrets.
- Export the current Cloud database through Lovable **More → Database → Manage → Settings → Export data**, then provide the export for inspection. A safe restore must inspect existing destination data, preserve functions/RLS/grants/sequences, handle Auth identities and owner IDs explicitly, and transfer image files plus private bucket policies separately. Do not assume application table copies transfer passwords or sign-in accounts.

### Vercel Preview and Production settings
1. Connect the repository and branch receiving these changes; enable Preview deployments for the branch under review.
2. Framework Preset: **Other**. Root Directory: project root. Node.js: **22.x**.
3. Install command: `bun install --frozen-lockfile`. Build command: `bun run build`.
4. Leave Output Directory override **disabled**. Nitro emits Vercel Build Output API files in `.vercel/output`; do not serve a static `dist` folder or add index.html rewrites.
5. Enable Vercel's system environment variables, including `VERCEL`, and redeploy after updating settings.
6. Set the five public/server configuration variables below in **both Preview and Production**, all pointing to the same backend. Use the existing Cloud public configuration to restore the current shop first, or wait until the external database transfer is verified. Vercel environment variables override repository public defaults at build time; do not edit generated clients or `.env`.
7. `SUPABASE_URL` and `VITE_SUPABASE_URL` must be the project origin only, **without `/rest/v1/`**.
8. Configure Auth Site URL and redirect allowlist for production and this project's controlled Preview origins. Keep email verification enabled. External Google sign-in needs provider configuration; the managed Lovable broker must not be assumed to work against external Auth.

### Acceptance checks still required
Open `/`, `/shop`, `/butchery`, `/kitchen`, `/auth`, `/admin` and refresh a deep link after redeploying. Then test customer checkout/cart, admin tabs and image uploads, rider assignments and password recovery against the selected backend. The Vercel build, Preview URL, runtime variables, external restore, Auth settings, photo transfer and authenticated flows remain unverified. Provide the exact Preview URL and Vercel Runtime Logs if it still fails. No Vercel account connection is available in this session.

## Earlier diagnosis (11 Nov 2026)
- Framework: TanStack Start v1 (SSR + server functions), Vite 7. Not a plain SPA — do NOT add SPA rewrites to vercel.json.
- https://mwanainchi-butchery-restaurant.vercel.app/ returns HTTP 500 on every route (`/`, `/shop`). The HTML shell renders, then the root
  loader's catalog server function fails, so the root error page ("This page didn't load") is shown and the page never hydrates —
  which is why links do nothing.
- Most likely cause: the server-side variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are not set in Vercel. Confirm in
  Vercel → Deployments → latest → Runtime Logs (not visible from Lovable).
- Code fix: catalog now falls back to the build-time `VITE_*` public values and fails with a clear message.
- The build config targets Cloudflare by default; Vercel needs its Nitro preset (set `NITRO_PRESET=vercel` in Vercel env if logs show
  missing handler / function errors).

## Vercel environment variables (Production + Preview)
Public (safe): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`
Server: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`; `LOVABLE_API_KEY` separately for the meal advisor AI (availability on Vercel unverified).
No active shop operation imports the privileged admin client: admin writes use the authenticated user's token and RLS. Do not add the exposed secret key to fix public catalogue or admin sign-in. The database connection string is for migration, not normal shop runtime.
Redeploy after changing any variable.

## Supabase / auth
Code points at the Lovable Cloud backend (project in `.env`). If you intend a separately created Supabase project, its schema,
data and migrations (supabase/migrations) must be applied there first — that was not done. Add the Vercel URL to the auth
Site URL / redirect list for password reset and email confirmation.

## Workflow
Lovable → GitHub (synced branch, usually `main`) → Vercel production branch must be the same branch. Database migrations are
never applied by Git sync. Roll back via Vercel → Deployments → Promote previous.
