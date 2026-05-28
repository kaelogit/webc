# How WebCell Proxy Store Makes Money

## Which Webshare plans to buy (matches their pricing page)

Webshare shows three plans on their site. **WebCell only uses two of them:**

| Webshare plan (what you see) | Price | Buy it? | WebCell product |
|------------------------------|-------|---------|-----------------|
| **Datacenter · Proxy Server** · 100 IPs · 250 GB | **$2.99/mo** | ✅ **Yes** | Shop → datacenter listings @ **₦2,000** each |
| **Static Residential** · 20 IPs · 250 GB | **$6.00/mo** | ✅ **Yes** | Shop → residential listings @ **₦3,500** each |
| **Rotating Residential** · 30M IPs · 1 GB | **$3.50/mo** | ❌ **No** | Wrong product — rotating pool, tiny bandwidth, not a dedicated IP per customer |

**Do not buy Rotating Residential** for the WebCell store. Customers expect one fixed IP for 30 days. Rotating gives a shared gateway with 1 GB total — that breaks the shop model.

After purchase, copy each plan's **Plan ID** from Webshare dashboard into Supabase:
- `WEBSHARE_DATACENTER_PLAN_ID` → datacenter $2.99 plan
- `WEBSHARE_RESIDENTIAL_PLAN_ID` → static residential $6 plan

---

## You do NOT pay for "API access"

Webshare's API is **free** with your account. You pay Webshare for **proxy subscriptions** (the actual IPs in your pool).

---

## How Webshare actually works (important)

| Question | Answer |
|----------|--------|
| Do individual IPs expire after 30 days? | **No.** IPs live in **your** Webshare account while **you** keep paying Webshare (~$2.99/mo for 100 datacenter). |
| What does the customer get? | **30 days of access** to one IP from your pool — one-time payment, no auto-renew. |
| What if a proxy stops working? | Webshare can **auto-replace** dead proxies after **15 minutes** "Not Working" (free). You also get **10 manual replacements/month** on paid plans. |
| What do customers do? | Contact **WebCell support within 4 hours** → you swap the IP on Webshare → update their record in Supabase. |

**Critical:** Disable Webshare **Auto-Replace** before selling IPs. Otherwise Webshare swaps dead IPs automatically and your customer's credentials break without you knowing.

**Option A — run once via API (recommended):**

Deploy `setup-webshare`, then:

```bash
curl -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/setup-webshare" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
```

This turns off all four auto-replace flags on your datacenter + residential plans.

**Option B — Webshare dashboard:**

Settings → [Replace Proxies](https://dashboard.webshare.io/proxy/settings?tab=2) → uncheck all auto-replace boxes → Save.

---

## US Datacenter ₦2,000 — the math

| Party | Pays | Gets |
|-------|------|------|
| **You → Webshare** | $2.99/mo for 100 datacenter IPs | Pool (~$0.03/IP/mo) |
| **User → You (Paystack)** | **₦2,000 one-time** | 30 days on 1 IP |
| **Your margin** | ~**₦1,950 per sale** (before Paystack fees) | |

Example: 50 datacenter sales/month → ~**₦97,500 revenue** (before Paystack), while Webshare costs you $2.99/mo for the pool.

---

## US / UK Residential ₦3,500 — the math

| Party | Pays | Gets |
|-------|------|------|
| **You → Webshare** | $6/mo for 20 static residential IPs | Pool (~$0.30/IP/mo) |
| **User → You (Paystack)** | **₦3,500 one-time** | 30 days on 1 IP |
| **Your margin** | ~**₦3,000 per sale** (before Paystack fees) | |

Example: sell all 20 residential IPs once → **₦70,000 revenue**, Webshare costs you **$6/mo**.

---

## Retail prices (one-time, no auto-renew) — charged in Naira

| Plan | Price | Access | Wholesale (est.) | Margin |
|------|-------|--------|------------------|--------|
| US Datacenter | **₦2,000** | 30 days | ~₦50 | ~₦1,950 |
| US / UK Residential | **₦3,500** | 30 days | ~₦500 | ~₦3,000 |

Residential static wholesale: Webshare Static Residential 20 IPs @ $6/mo ≈ $0.30/IP.

---

## Customer flow

```
Shop → browse location (masked IP) → Buy ₦2,000 (Paystack one-time)
    → My Proxies (full credentials) → assign to app
    → 30 days later access expires → buy again if they want
```

Broken proxy within 4 hours → customer emails support → you replace on Webshare dashboard → update `purchased_proxies` row.

---

## Setup checklist (Webshare)

1. Sign up at [webshare.io](https://www.webshare.io)
2. Buy **Datacenter 100 @ $2.99/mo** (and Static Residential if selling residential)
3. Run **`setup-webshare`** once (see above) to disable auto-replace
4. Dashboard → API Keys → create key
5. Supabase secrets:
   ```
   WEBSHARE_API_KEY=...
   WEBSHARE_DATACENTER_PLAN_ID=...
   WEBSHARE_RESIDENTIAL_PLAN_ID=...
   ```
6. Deploy: `setup-webshare`, `list-proxy-inventory`, `provision-proxy`, `create-proxy-checkout`

Paystack uses **one-time transactions** — no subscription plan IDs needed for proxies.

---

## When you run out of IPs

All 100 sold → wait for 30-day access to expire (automatic) → IPs return to shop.

Expired proxies are cleaned up when the shop loads, on sync, and at app startup. Apps using an expired proxy are switched back to direct connection.

---

## Local storage — SQLite ✅

Desktop data is stored in **`webcell.db`** (SQLite with WAL mode + indexes) at:
`%APPDATA%/WebCell/webcell.db` (Windows)

- If you had old **`webcell.json`**, it auto-migrates on first launch then renames to `webcell.json.migrated`
- Handles 500+ users locally without rewriting a giant JSON file on every save
- **Supabase `schema.sql` is separate** — that's your cloud backend (auth, proxy shop, admin reports). Still required for online features.

---

## Support replacements (your process)

### Customer — where to report

**Proxy Store → My Proxies → Report issue** on any purchased proxy (within 4 hours of purchase).

This submits to your **Admin Reports** panel — not email.

### Admin — where you receive reports

1. Log into WebCell with your admin email (`VITE_WEBCELL_ADMIN_EMAILS` / `WEBCELL_ADMIN_EMAILS`)
2. Sidebar → **Admin Reports** (only visible to you)
3. Select a report → **Replace proxy on Webshare** (auto-swaps IP + updates customer record)
4. Customer clicks **Sync purchases** to get new credentials

Or dismiss if invalid.

### Manual fallback

1. Customer clicks **Report issue** in My Proxies (pre-fills email with proxy ID)
2. Verify purchase was within **4 hours**
3. Webshare dashboard → Manual Replacement (or API) for that IP
4. Update `purchased_proxies` with new server/port/user/pass
5. Customer clicks **Sync purchases**

Webshare docs: [Changing Your Proxies](https://help.webshare.io/en/articles/8370523-changing-your-proxies)
