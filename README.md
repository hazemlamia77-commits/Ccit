# CCIT SYRIA — منصة CCIT الرقمية المتكاملة

A complete premium digital ecosystem for **CCIT SYRIA** — authorized CCIT device agents in Aleppo (Al-Jamiliyah, شارع القلعة جي), including a public Arabic-first storefront, a persistent-database CRM at `/admin`, and end-to-end order / warranty / support workflows.

> **الويب سايت + نظام إدارة متكامل** — متجر إلكتروني عربي RTL مع إدارة كاملة للطلبات والعملاء والضمان والدعم.

---

## Quick start

```bash
npm install
npm run build
npm run start          # serves http://localhost:3000
```

Dev mode: `npm run dev`. Type-check: `npx tsc --noEmit`.

The SQLite database (`data/ccit.sqlite`, git-ignored) is **created and seeded automatically** on first request.

### Demo credentials

| Role | Username | Password |
|---|---|---|
| Super Admin | `admin` | `Admin@CCIT2026` |
| Store Manager | `manager` | `Manager@CCIT2026` |
| Sales | `sales` | `Sales@CCIT2026` |
| Inventory | `inventory` | `Stock@CCIT2026` |
| Support | `support` | `Support@CCIT2026` |

Change these in production (Settings → Employees, or directly in the DB).

---

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 3.4** with the CCIT palette (Green `#65B82E`, Deep Green `#174A2E`, Soft White `#F5F8F3`, Dark Charcoal `#202820`)
- **SQLite** via Node's built-in `node:sqlite` — persistent relational DB, zero native builds (Supabase was unavailable in the build sandbox; the schema is portable to Postgres)
- **Framer Motion** (UI transitions) · **GSAP** (hero parallax) · **Three.js / R3F** (3D smartphone showcase, mobile-optimized)
- **Zod** validation · **bcryptjs** password hashing · HttpOnly session cookies
- **@fontsource** Cairo / Tajawal / Inter (no external font CDNs)

## Architecture

```
src/
├── lib/
│   ├── db.ts            # node:sqlite schema + helpers (tx, logActivity, auto-seed)
│   ├── seed.ts          # demo dataset (products, orders, leads, warranty…)
│   ├── auth.ts          # sessions, login, RBAC guards (requirePage)
│   ├── permissions.ts   # pure RBAC map (safe for client AND server)
│   ├── api.ts           # server-only API helpers (requireArea, getSetting…)
│   ├── dictionaries.ts  # AR/EN dictionaries + langFromCookie (pure)
│   ├── catalog.ts       # server product queries
│   ├── catalog-shared.ts# client-safe product types/helpers (no db import)
│   ├── admin-stats.ts   # executive dashboard aggregates (all from DB)
│   ├── tones.ts         # shared badge tone helpers (server+client safe)
│   └── i18n.tsx / settings.tsx / shop.tsx   # client contexts
├── app/
│   ├── (site)/          # public storefront: home, products, cart, checkout,
│   │                    #   order/[number], warranty, support, contact
│   ├── admin/           # /admin/login + (panel) guarded CRM
│   │   └── (panel)/     # dashboard, leads, customers, products, categories,
│   │                    #   orders(+invoice), sales, inventory, warranty,
│   │                    #   tickets, suppliers, reports, employees, settings
│   └── api/             # public APIs + /api/admin/* (RBAC-protected)
├── components/
│   ├── site/            # Navbar, Hero, PhoneShowcase, CatalogClient, …
│   └── admin/           # AdminShell, charts, tables, kanban, managers
```

### Key rules the code follows

- **No invented data** — products, specs, and warranty periods are admin-managed; the demo seed is clearly marked and can be wiped (Settings → danger zone).
- **No fake online payments** — orders are *order requests* confirmed via COD / WhatsApp / bank transfer. Payment status is recorded manually by staff.
- **WhatsApp is admin-configurable** — the floating button, checkout, and confirmation pages all read `whatsapp_number` from Settings (placeholder until the owner supplies the real number).
- **Server-side RBAC** — every `/api/admin/*` route calls `requireArea()`; admin pages call `requirePage()`. Roles: Super Admin, Store Manager, Sales, Inventory Manager, Customer Support.
- **No credentials in the frontend**, no localStorage as a database (localStorage is only used for cart + language preference).
- **Audit log** — every mutation writes to `activities` with user, entity, and action.

### Order numbering

| Entity | Pattern |
|---|---|
| Orders | `CCIT-O-1001…` |
| Warranty records | `CCIT-W-201…` |
| Warranty claims | `CCIT-WC-301…` |
| Support tickets | `CCIT-T-501…` |

### SEO

- Per-page `generateMetadata` (AR/EN titles + descriptions), `sitemap.xml` (published products included), `robots.txt`, `not-found` page, JSON-LD structured data on products.
- `htmlLimitedBots: /.*/` in `next.config.mjs` forces metadata into `<head>` for every user agent (Next 15.2+ otherwise streams it into `<body>` for normal browsers).

## Environment

| Variable | Default | Purpose |
|---|---|---|
| `CCIT_SITE_URL` | `https://ccit-syria.example.com` | Canonical URL for sitemap/robots/OG |
| `CCIT_HTTPS` | `0` | Set `1` behind HTTPS to mark cookies `Secure` |
| `CCIT_ALLOW_RESEED` | — | Set `0` to disable the Settings danger-zone reseed |

## Instagram

Official profile: [instagram.com/ccitsyria](https://www.instagram.com/ccitsyria/) (link managed via Settings → Social).
