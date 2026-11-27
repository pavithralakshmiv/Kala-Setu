# KalaSetu – Local Artisan & Handicraft Marketplace
*Connecting Artisans, Preserving Traditions.*

A complete React + Supabase marketplace connecting Indian artisans, customers, NGOs and administrators.
All 75 screens, four roles, a full order flow, an Indian craft-heritage module, a community feed and an admin console.

**Stack:** React 18 · Vite · Tailwind CSS · React Router · Framer Motion · Recharts · Lucide · React Hook Form + Zod ·
Supabase (Postgres, Auth, Storage, RLS, Edge Functions) · OpenStreetMap embeds · PWA · GitHub + Vercel.
No Java is needed: the backend is Supabase, so no custom server exists to host.

---

## 1. Run it in 2 minutes (Demo mode, no accounts needed)

```bash
npm install
npm run dev          # http://localhost:5173
```

With no Supabase variables set, the app runs in **Demo mode**: sample artisans, products, orders and posts live in
your browser's `localStorage`. A banner says so on every page, and all demo content is fictional sample data.

Demo logins (password `Demo@1234`): `customer@demo.kalasetu`, `artisan@demo.kalasetu`, `ngo@demo.kalasetu`, `admin@demo.kalasetu`
(use the quick-fill chips on the login page; admin signs in at `/admin/login`).

> ⚠️ Demo mode has **no real security**: it exists to explore the product. Real authorization is enforced only by Supabase RLS (below).

Quality checks:
```bash
npm run check        # syntax/import check + 13 business-logic tests (orders, stock, transitions, reviews, moderation)
```

## 2. Connect Supabase (Live mode)

1. Create a free project at <https://supabase.com>.
2. **SQL Editor** → run these files **in order** (copy/paste each):
   `supabase/01_schema.sql` → `02_functions_triggers.sql` → `03_rls.sql` → `04_storage.sql` → `05_seed.sql`
3. **Project Settings → API**: copy the *Project URL* and the **anon** key.
4. `cp .env.example .env.local` and fill in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=...anon key...
   ```
   ⛔ **Never** put the `service_role` key in any `VITE_*` variable or frontend file. It bypasses RLS.
5. **Authentication → Providers → Email**: keep *Confirm email* ON (production). For quick local testing you may turn it off.
6. **Authentication → URL Configuration**: Site URL = your Vercel URL; add `http://localhost:5173/**` and your Vercel URL to Redirect URLs
   (used by email verification and password reset).
7. `npm run dev`: the demo banner disappears; you are on live data.

### Creating the first administrator
Admins can **never** be created from the app (the signup trigger ignores any `admin` role). Sign up normally, then in the SQL editor:
```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where email = 'you@example.com'
on conflict do nothing;
```
Sign in at `/admin/login`.

### Storage
`04_storage.sql` creates buckets `avatars`, `product-images`, `post-images` (public read) and `verification-docs` (**private**),
with per-user folder write policies (`<user_id>/<file>`), a 2–5 MB size limit and MIME allow-lists. Admins read verification documents through short-lived signed URLs.

## 3. Security model

| Concern | How it is handled |
|---|---|
| Role assignment | `user_roles` table; no client INSERT/UPDATE policy; signup trigger whitelists `customer/artisan/ngo`. Frontend role values are never trusted. |
| Customer privacy | RLS: carts, wishlists, addresses, orders, notifications, complaints are visible only to their owner (+ admin; orders also to the selling artisan). |
| Artisans | Can only create/edit their own products; creation requires `verification_status = 'approved'`; new products and name/description edits go to `pending` moderation (trigger-enforced). |
| NGOs | Can only manage their own events; publishing and collaboration requests require an approved NGO. |
| Orders & stock | Clients cannot write orders. `place_order` / `set_order_status` (SECURITY DEFINER) read prices and stock from the DB, split orders per artisan, validate transitions, restock on cancel. |
| Payments | Only `cod` and a clearly labelled **test (sandbox)** method exist. Nothing is marked paid without server-side verification. Razorpay edge functions (HMAC-verified) are included for later. |
| Moderation fields | Triggers reset ratings, counters, status and verification columns on any client write. |
| Reviews | Only buyers of a *delivered* order may review (RLS); one review per product per customer. |
| Uploads | Client validates type/size; buckets enforce MIME + size; verification docs are private. |
| Secrets | Only the anon key is used client-side. Edge-function secrets live in Supabase secrets. |

## 4. Deploy

### GitHub
```bash
git init && git add . && git commit -m "KalaSetu"
git branch -M main
git remote add origin https://github.com/<you>/kalasetu.git
git push -u origin main
```
### Vercel
1. <https://vercel.com> → **Add New → Project** → import the repo (Framework: *Vite*, build `npm run build`, output `dist`).
2. **Environment Variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (optionally `VITE_RAZORPAY_KEY_ID`, `VITE_AI_ENDPOINT`).
3. Deploy, then add the resulting URL to Supabase **Auth → URL Configuration**.
`vercel.json` already contains the SPA rewrite and security headers.

### Production checklist
- Email confirmation ON; configure a custom SMTP provider (Supabase's default sender is rate-limited).
- Run `05_seed.sql`, create the admin (above), then in **Admin → Settings** turn **Test payments off**.
- Replace illustrations with real product photos (artisans upload them; see below).
- Review `vercel.json` headers; add a CSP if you embed more third-party content.

## 5. Optional services
- **Razorpay (future):** `supabase functions deploy create-razorpay-order verify-razorpay-payment`, set `RAZORPAY_KEY_ID/SECRET` with `supabase secrets set`,
  extend `place_order` to accept `razorpay` and call the functions from checkout. The UI shows it as "Coming soon" until then.
- **AI craft guide:** works out of the box from built-in heritage data. To use an LLM, deploy `craft-assistant` with any
  OpenAI-compatible endpoint (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`) and set `VITE_AI_ENDPOINT` to the function URL. If unset or failing, the built-in guide answers.

## 6. Project structure
```
supabase/        01..05 SQL files, edge functions
src/
  lib/           db.js (Supabase | demo data layer), supabase.js, validation (Zod), crafts.js, art.js, i18n, recommend
  services/      api.js – business actions (orders, reviews, verification, uploads…)
  context/       Auth, Cart+Wishlist, UI (toasts, confirm), I18n
  layouts/       SiteLayout (top nav + mobile bottom nav), DashboardLayout (sidebar)
  components/    ui kit, cards, India map, search, craft assistant, guards
  pages/         auth/ customer/ artisan/ ngo/ admin/ heritage/ community/ public/
public/          PWA manifest, service worker, icons
scripts/         check-syntax.mjs, test-demo.mjs
docs/SCREENS.md  75-screen → route map
```

## 7. Design system
Terracotta `#783D2D` · Sand `#E9D8BE` · Ivory `#F7F0E5` · Forest `#344B3A` · Gold `#C18A4A`.
Cormorant Garamond (headings) + DM Sans (body). Signature motifs: *jharokha arch* image frames, a subtle lotus-jali pattern, gold diamond dividers.
Mobile uses a bottom tab bar; desktop uses a top bar and role sidebars (layouts are separate, not shrunken).

## 8. Honest notes & limitations
- **Photography:** no stock photos are bundled or hot-linked (they cannot be verified or licensed from here). Until a product has an uploaded photo, the app shows
  built-in illustrated craft art, so there are no broken images. Artisans upload real photos in *Add product*.
- **Sample data** exists only in Demo mode and is labelled; Live mode starts empty (categories + settings only).
- **Heritage text** is deliberately short and general (no dates or claims that cannot be verified). Review it with a cultural expert before expanding.
- **Map** is illustrative, not an authoritative boundary.
- **Shipping** is ₹99 per artisan order, free above ₹5,000 (see `place_order`); no logistics-partner integration.
- Artisan earnings show gross product sales; no platform commission or payouts are implemented.
- Multilingual: English / Hindi / Kannada cover navigation and key UI strings; other text is English.
- Offline: app shell and previously viewed public lists are cached; ordering needs a connection.
- The SQL and Supabase-mode code paths could not be executed in the build environment (no database or network). The demo-mode logic is covered by `npm run test:demo`;
  please run the SQL files and walk through the four journeys below once on your own project.

## 9. Manual test journeys
- **Customer:** Register → verify email → Login → Explore/filter → Product → Add to cart → Checkout (COD) → Orders → Track.
- **Artisan:** Register → `/studio/onboarding` → Verification upload → *(admin approves)* → Add product → *(admin approves)* → customer orders → Manage orders → mark confirmed → shipped → delivered.
- **NGO:** Register → profile → Verification → *(admin approves)* → Discover artisans → Request collaboration → Create workshop → customer registers → Participants (CSV).
- **Admin:** `/admin/login` → Verifications (approve) → Product moderation (approve) → Users → Analytics & CSV reports.
