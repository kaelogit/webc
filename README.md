# WebCell v0.4.1

Install websites as isolated desktop apps — WebCatalog-style catalog, built-in browser shell, fingerprint profiles, Proxy Store, SMS Store, and per-app settings.

## Quick start

```bash
cd webcell
npm install
npm run dev
```

## Features

- **Catalog install** — 40+ apps, one-click install
- **Browser shell** — tabs, toolbar, right-click menus; Vertical / Classic / Wide layouts
- **Per-app settings** — network (proxy), startup, link rules, storage, display, app lock
- **Global settings** — 7 light + 6 dark themes, downloads, spell check, sync, launch at login
- **Fingerprint isolation** — unique browser profile per app
- **Proxy Store** — buy residential/datacenter IPs; assign per app (Direct / BYOP / Purchased)
- **SMS Store** — buy credits, activate virtual numbers, receive OTP codes (5sim)
- **App Lock** — PIN per app
- **Spaces** — group apps into workspaces
- **Cloud sync** — Supabase auth + sync
- **Premium** — ₦8,000/mo, 7-day trial, 10 free apps

## Distribution

```bash
npm run dist:win     # Windows installer + APPX
npm run dist:mac     # macOS DMG (on Mac)
npm run dist:store   # Microsoft Store APPX only
```

See [PACKAGING.md](PACKAGING.md) for Microsoft Store and macOS notarization.

## Setup

1. Copy `.env.example` → `.env`
2. Run `supabase/schema.sql` and migrations in Supabase SQL Editor
3. Deploy edge functions: `supabase functions deploy`
4. Set Supabase secrets: `FIVESIM_API_KEY`, Paystack keys, Webshare key (for Proxy Store)

## Stack

Electron · React · Tailwind · Zustand · Supabase · Paystack · 5sim
