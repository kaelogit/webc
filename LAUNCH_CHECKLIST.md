# WebCell — Full Launch Checklist

Tick each box as you go. Order matters — do sections top to bottom.

---

## Phase 0 — Accounts (create these first)

- [ ] **GitHub** — code repo (optional but recommended)
- [ ] **Supabase** — [supabase.com](https://supabase.com) → New project
- [ ] **Paystack** — [paystack.com](https://paystack.com) → create account (Nigeria supported)
- [ ] **Webshare** — [webshare.io](https://www.webshare.io) → account + API key
- [ ] **Domain / email** (optional) — `support@yourdomain.com` for support (change in `src/shared/proxyStore.ts` → `PROXY_SUPPORT_EMAIL`)

---

## Phase 1 — Supabase database

- [ ] Open Supabase → **SQL Editor**
- [ ] Paste and run entire file: `supabase/schema.sql`
- [ ] Confirm tables exist: `subscriptions`, `spaces`, `installed_apps`, `purchased_proxies`, `proxy_reports`
- [ ] Confirm trigger `on_auth_user_created` creates **free** plan (not auto-trial)
- [ ] Run `supabase/migrations/002_free_signup_optional_trial.sql` if DB was created with old auto-trial trigger
- [ ] Supabase → **Authentication** → **Providers** → **Email** → turn **OFF** “Confirm email” (desktop app — no website redirect yet)
- [ ] Optional later (when you have a domain): enable confirm email + set Site URL + transactional emails
- [ ] Copy **Project URL** → `VITE_SUPABASE_URL`
- [ ] Copy **anon public key** → `VITE_SUPABASE_ANON_KEY`
- [ ] Copy **service_role key** (Settings → API) — **never put in the Electron app**, only Supabase secrets

---

## Phase 2 — Supabase Edge Functions (deploy all 11)

Install CLI once:
```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

Deploy each function:
```bash
cd webcell
supabase functions deploy setup-webshare
supabase functions deploy list-proxy-inventory
supabase functions deploy expire-proxies
supabase functions deploy provision-proxy
supabase functions deploy create-proxy-checkout
supabase functions deploy start-premium-trial
supabase functions deploy paystack-webhook
supabase functions deploy submit-proxy-report
supabase functions deploy admin-list-reports
supabase functions deploy admin-replace-proxy
supabase functions deploy admin-update-report
supabase functions deploy create-checkout
```

Or deploy all at once:
```bash
supabase functions deploy
```

- [ ] All 11 functions show as deployed in Supabase Dashboard → Edge Functions

---

## Phase 3 — Supabase secrets (Dashboard → Edge Functions → Secrets)

Set **every** secret below (not in `.env` committed to git):

| Secret | Value | Required for |
|--------|-------|--------------|
| ~~`SUPABASE_URL`~~ | **Auto-injected** — do not add manually | Already available to all functions |
| ~~`SUPABASE_SERVICE_ROLE_KEY`~~ | **Auto-injected** — do not add manually | Already available to all functions |
| `WEBSHARE_API_KEY` | Token from Webshare dashboard | Proxy shop |
| `WEBSHARE_DATACENTER_PLAN_ID` | Plan ID from Webshare (datacenter $2.99) | Datacenter inventory |
| `WEBSHARE_RESIDENTIAL_PLAN_ID` | Plan ID from Webshare (static $6) | Residential inventory |
| `PAYSTACK_SECRET_KEY` | `sk_test_...` or `sk_live_...` | Payments |
| `PAYSTACK_WEBHOOK_SECRET` | From Paystack webhook settings | Payment confirmation |
| `PAYSTACK_PLAN_CODE` | e.g. `PLN_xxx` from Paystack Plans | Premium subscription |
| `PAYSTACK_PREMIUM_AMOUNT` | `8000` (optional — default ₦8,000/mo) | Premium price |
| `PAYSTACK_CURRENCY` | `NGN` | Nigerian Naira |
| `WEBCELL_ADMIN_EMAILS` | `you@email.com` | Admin Reports panel |
| `APP_URL` | `https://webcell.app` or your site | Paystack redirect URLs |

- [ ] All secrets saved in Supabase Dashboard

**Note:** Proxy checkout uses **dynamic one-time amounts** (₦2,000 / ₦3,500) — no extra Paystack product IDs needed.

---

## Phase 4 — Local `.env` (Electron app)

Create `webcell/.env` from `.env.example`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...

VITE_WEBCELL_ADMIN_EMAILS=you@yourdomain.com

VITE_PAYSTACK_CHECKOUT_URL=https://paystack.com/pay/...   # Premium — or use create-checkout edge fn
```

- [ ] `.env` file created (never commit to git — add to `.gitignore` if not already)
- [ ] Restart app after changing `.env`: `npm run dev`

---

## Phase 5 — Webshare (proxy inventory)

Buy on [webshare.io](https://www.webshare.io):

- [ ] **Datacenter · Proxy Server** — 100 IPs · 250 GB · **$2.99/mo**
- [ ] **Static Residential** — 20 IPs · 250 GB · **$6.00/mo**
- [ ] **Do NOT buy** Rotating Residential $3.50 (wrong product)

Then:

- [ ] Create **API key** → Dashboard → API Keys
- [ ] Copy **Datacenter Plan ID** → `WEBSHARE_DATACENTER_PLAN_ID` secret
- [ ] Copy **Static Residential Plan ID** → `WEBSHARE_RESIDENTIAL_PLAN_ID` secret
- [ ] Run **setup-webshare once** (disables auto-replace on sold IPs):

```bash
curl -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/setup-webshare" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
```

- [ ] Response shows `"ok": true`

---

## Phase 6 — Paystack (payments)

### Test mode first

- [ ] Paystack Dashboard → **Settings → API Keys & Webhooks** → copy **Test Secret Key** → `PAYSTACK_SECRET_KEY`

### Premium subscription (₦8,000/mo default)

- [ ] **Plans** → Create plan **WebCell Premium** (monthly, **₦8,000** in NGN)
- [ ] Copy **Plan Code** (e.g. `PLN_xxx`) → `PAYSTACK_PLAN_CODE` in Supabase secrets
- [ ] Set `PAYSTACK_PREMIUM_AMOUNT=8000` and `PAYSTACK_CURRENCY=NGN`
- [ ] Optional: Payment Page → `VITE_PAYSTACK_CHECKOUT_URL` in local `.env`

### Webhook

- [ ] Settings → **Webhooks** → Add URL:
  ```
  https://YOUR_PROJECT.supabase.co/functions/v1/paystack-webhook
  ```
- [ ] Copy **Webhook secret** → `PAYSTACK_WEBHOOK_SECRET`

### Proxy payments

- [ ] No extra Paystack products needed — proxy uses dynamic ₦2,000 / ₦3,500 one-time checkout

---

## Phase 7 — Admin access

- [ ] Set `VITE_WEBCELL_ADMIN_EMAILS=your@email.com` in local `.env`
- [ ] Set `WEBCELL_ADMIN_EMAILS=your@email.com` in Supabase secrets (same email)
- [ ] Register / log in to WebCell with that exact email
- [ ] Confirm **Admin Reports** appears in sidebar
- [ ] Non-admin users should **not** see Admin Reports

---

## Phase 8 — End-to-end test (Test mode)

Use Paystack test card: `4084 0840 8408 4081` · any future date · any CVV · PIN `0000` · OTP `123456`

Or use Paystack test mode with your test keys.

### Auth & apps
- [ ] Sign up new account
- [ ] Log in / log out works
- [ ] Install app from Catalog (e.g. Tinder, Heated Affairs)
- [ ] Pick display mode (Vertical / Classic / Wide)
- [ ] App opens in isolated window

### Proxy store
- [ ] Proxy Store → **Shop** shows real Webshare inventory (not demo)
- [ ] Select proxy → **Buy ₦2,000** or **Buy ₦3,500**
- [ ] Paystack checkout completes
- [ ] **Sync purchases** → credentials in **My Proxies**
- [ ] Assign proxy to app: Dashboard → 🌐 → Purchased

### Admin / support
- [ ] Customer: **Report issue** on proxy (within 4 hours of purchase)
- [ ] Admin: **Admin Reports** → see report
- [ ] Admin: **Replace proxy on Webshare** → resolved
- [ ] Customer: **Sync purchases** → new credentials

### Premium
- [ ] Upgrade page opens Paystack checkout
- [ ] Webhook updates subscription in Supabase
- [ ] Premium badge / unlimited apps works

### Expiry (optional quick test)
- [ ] Manually set `expires_at` in past on a test proxy row → Sync → proxy moves to **Expired**, IP back in Shop

---

## Phase 9 — App icons & branding

- [ ] Create 1024×1024 PNG logo
- [ ] Generate `assets/icons/icon.ico` (Windows)
- [ ] Generate `assets/icons/icon.icns` (macOS)
- [ ] See `assets/icons/README.md` for tools

---

## Phase 10 — Build & distribute (Windows)

```bash
npm run build
npm run dist:win
```

- [ ] Installer appears in `release/` folder
- [ ] Install on a clean PC and test full flow
- [ ] **Code signing** (recommended) — Windows Authenticode cert to avoid SmartScreen warnings
- [ ] Optional Microsoft Store: `npm run dist:store` + Partner Center account (see `PACKAGING.md`)

---

## Phase 11 — Go live (production)

Switch from test to live when everything above passes:

- [ ] Paystack → toggle **Live mode**
- [ ] Replace `PAYSTACK_SECRET_KEY` with live key in Supabase secrets
- [ ] Create new **live** webhook URL + update `PAYSTACK_WEBHOOK_SECRET`
- [ ] Create live Premium plan → update `PAYSTACK_PLAN_CODE`
- [ ] Rebuild app with production `.env`: `npm run dist:win`
- [ ] Distribute installer (website, Store, etc.)

---

## Phase 12 — After launch (ongoing)

- [ ] Monitor Webshare pool — buy more IPs when shop runs low
- [ ] Monitor **Admin Reports** for broken proxies
- [ ] Webshare bill ~$9/mo ($2.99 DC + $6 static) while you sell from pool
- [ ] Add catalog apps in `src/shared/catalog.ts` anytime
- [ ] Change support email in `src/shared/proxyStore.ts` if needed
- [ ] macOS build later: `npm run dist:mac` + Apple notarization (`PACKAGING.md`)

**Local desktop DB:** SQLite `webcell.db` (auto-migrates from old `webcell.json`). No action needed.

---

## Quick reference — all env vars

### Local `.env` (Electron — safe to expose anon key)
| Variable | Example |
|----------|---------|
| `VITE_SUPABASE_URL` | `https://xxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbG...` |
| `VITE_WEBCELL_ADMIN_EMAILS` | `you@email.com` |
| `VITE_PAYSTACK_CHECKOUT_URL` | Premium payment page (optional) |

### Supabase secrets (server only — never in app)
| Variable | Purpose |
|----------|---------|
| `WEBSHARE_API_KEY` | Webshare API |
| `WEBSHARE_DATACENTER_PLAN_ID` | Datacenter plan |
| `WEBSHARE_RESIDENTIAL_PLAN_ID` | Static residential plan |
| `PAYSTACK_SECRET_KEY` | Paystack API |
| `PAYSTACK_WEBHOOK_SECRET` | Webhook verification |
| `PAYSTACK_PLAN_CODE` | Premium monthly plan |
| `PAYSTACK_PREMIUM_AMOUNT` | Premium price in Naira (default 8000) |
| `PAYSTACK_CURRENCY` | `NGN` |
| `WEBCELL_ADMIN_EMAILS` | Admin panel access |
| `APP_URL` | Paystack redirect base URL |

---

## Minimum monthly costs (you pay)

| Service | Cost |
|---------|------|
| Webshare Datacenter 100 | $2.99/mo |
| Webshare Static Residential 20 | $6.00/mo |
| Supabase | Free tier OK to start |
| Paystack | ~1.5% + ₦100 local / ~3.9% international |
| **Total fixed** | **~$9/mo** + Paystack fees on sales |

---

## If something breaks

| Problem | Check |
|---------|-------|
| Shop empty | Webshare API key, plan IDs, `list-proxy-inventory` logs |
| Payment works but no proxy | Paystack webhook, `provision-proxy` logs |
| No Admin Reports | Email matches in both `VITE_` and `WEBCELL_ADMIN_EMAILS` |
| Can't log in | `VITE_SUPABASE_*` in `.env`, email confirmation off in Supabase Auth |
| Demo proxies instead of real | Supabase not configured or edge function failed — check console |

Docs: `PROXY_BUSINESS.md` · `PACKAGING.md` · `PLAN.md`
