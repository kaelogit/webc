# WebCell — Execution Plan

## Phase 4 — Growth ✅

- [x] **Proxy Store** — buy residential/datacenter IPs as add-on
- [x] Assign purchased proxy per app (Direct / BYOP / Purchased)
- [x] **App Lock** — 4–8 digit PIN per app
- [x] **Microsoft Store** — APPX target in electron-builder
- [x] **macOS packaging** — DMG + hardened runtime + entitlements
- [x] `PACKAGING.md` — full distribution guide
- [x] Supabase sync for purchased proxies + lock state

## Phase 5 — Browser shell & polish ✅ (v0.4.2)

- [x] **Browser shell** — tabs, toolbar, context menus, home URL
- [x] **Display modes** — Vertical (phone), Classic (top tabs), Wide (sidebar tabs)
- [x] **Per-app settings** — network, startup, link rules, storage, display, lock
- [x] **Global settings** — themes, downloads, spell check, sync, launch at login
- [x] **7 light + 6 dark themes**
- [x] **SMS Store** — credits, activation, OTP polling (5sim backend)
- [x] **Proxy Store UX** — shop + My Proxies consolidated; app routing overview
- [x] **App icons** — cached locally for dashboard + Windows taskbar
- [x] **Settings toggles** — preferences IPC + persistence

---

## v0.4.2 — Ready to ship

Operational checklist before release:

1. Set `FIVESIM_API_KEY` in Supabase secrets (SMS Shop)
2. Verify Paystack + Webshare secrets in Supabase
3. `npm run build` then `npm run dist:win`
4. Smoke test installed app: catalog, browser shell, Proxy Store, SMS Store, settings
5. Submit to Microsoft Store (optional)
6. Sign & notarize macOS build (optional)

## Future (not in v0.4.2)

- Chrome extension support
- Multiple profiles per app (WebCatalog-style — intentionally skipped)
- Performance tuning (RAM/CPU limits)
- Per-app dark theme for app windows
