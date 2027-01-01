<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Keep external data-transfer scripts outside src and require a secure destination URI plus a temporary table export. Why: migration credentials/customer records must never enter the app bundle or repository.
- Select Nitro's Vercel preset only when VERCEL=1; retain the managed default elsewhere. Why: external Preview/Production builds need server functions without changing Lovable hosting.
- Vercel builds must explicitly target the shop's own external Supabase project and pass the build-time database check; never rely on the repository's Lovable Cloud defaults. Why: Preview/Production must share the intended external data and auth without exposing secret keys.
- External builds materialise all hosted asset pointers into public paths before Vite runs; fail on missing or invalid files. Why: Vercel lacks Lovable's asset proxy, while unchanged URLs preserve logos and future uploaded brand assets without committing downloads.
- Orders are created only through the `place_order` database function, which re-prices items, checks stock/zone/discount and deducts stock — never insert orders from the client. Why: prices and availability must be validated server-side.
- Product images are referenced by `image_key` mapped in `src/lib/images.ts`. Why: bundled assets, no storage needed yet.
- Public catalogue (products, zones, settings) loads via the `getCatalog` server function with the publishable key. Why: SSR-safe public reads.
- Admin access comes only from the user_roles table (has_role); the provisioned owner auth ID is auto-granted admin by a trigger once its email is confirmed. Why: no hardcoded credentials, no client-side role checks.
- Shared authentication state is owned by AuthProvider with one nonblocking Auth subscription; protected route gates remain integration-managed and role checks use authenticated server functions. Why: avoid session races and competing listeners.
- Retain the existing enum-backed user_roles model; resolve the highest assigned role on the server and repair only missing customer identities. Why: preserve existing RLS without introducing parallel permission tables.
- Checkout submits through an authenticated TanStack server function to place_order, never a parallel Express service. Why: the existing server runtime and database function own verified identity and pricing.
- Private admin entry is a public sign-in surface with no registration; dashboard routes are unnested under the managed authenticated layout and revalidate active administrator access server-side. Why: direct URLs remain secure without exposing private entry in storefront menus.
- Rider signup metadata is only an application request: the trusted signup trigger assigns a nonprivileged rider role and pending profile; approval and delivery transitions are locked database functions. Why: browser metadata cannot establish approval or privileged access.
- Uploaded product photos live in the private `product-images` bucket; products store `upload:<path>` in image_key and getCatalog swaps it for a signed URL. Why: workspace blocks public buckets.
- Only super_admin may grant or revoke admin/super_admin roles, via SECURITY DEFINER list_admins/set_admin_role (self-removal and removing the last super_admin are blocked); schema changes must also be applied to the external Vercel database. Why: trusted, auditable admin provisioning on both hosts.
- Google sign-in uses the Lovable broker only on Lovable hosts; other hosts (Vercel) call the database's own Google provider. Why: the /~oauth relay 404s outside Lovable hosting.
- Homepage preparation footage uses hosted asset pointers with a poster fallback, muted inline playback and reduced-motion/visibility controls. Why: accessible mobile playback and external-host asset packaging must remain reliable.
- Manual Paybill payments: customers submit the M-Pesa code via `submit_paybill_code` (sets `verifying`); only admins mark paid. Paybill/account live in store_settings. Why: frontend must never mark electronic payments paid.
- Section colour comes from tokens: `--primary` is the butchery colour by default and `.theme-kitchen` (kitchen route, kitchen product cards and dialogs) re-points it; the `halal` token is used only for Halal badges; badges use the `sticker` utility. Why: one switch per section, no hard-coded brand colours in components.

- Share images are defined per leaf route; root context supplies the request-derived asset origin without root image tags. Why: each page has a unique preview that resolves on managed and external hosts without exposing private data.
- Hosted asset pointers are self-hosted as committed files under `public/__l5e/assets-v1/`; builds verify the local copies and never download at build time. Why: production builds must be deterministic and independent of Lovable's origin. Refresh a new hosted asset explicitly with `bun scripts/prepare-hosted-assets.ts --download`.
- Checkout offers only M-Pesa Paybill and cash, defined in `src/lib/payment-methods.ts` and shared with the order server function. Why: every offered method must be settleable; card and automatic M-Pesa prompts stay out until a payment provider is integrated.
- The meal advisor calls Vercel AI Gateway through the AI SDK on every host (automatic OIDC on Vercel, `AI_GATEWAY_API_KEY` elsewhere). Why: production needs no Lovable gateway key.
- `.env` is not tracked; Vercel supplies `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_SUPABASE_PROJECT_ID` from project settings. Why: no database defaults live in the repository.
