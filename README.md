# YourStore platform: customer shop + owner admin

Two websites that share one database. They are built for an electronics and appliances retailer in Pakistan that sells two ways: full payment (cash, card, JazzCash, Easypaisa, Raast, bank transfer) or installments with at least 30% down. The system works for 1 store or 10+ stores.

| Site | Folder | Local URL | Who uses it |
|---|---|---|---|
| Customer shop | `apps/shop` | http://localhost:3000 | Customers: browse, build an installment plan, check out, pay installments online |
| Owner admin | `apps/admin` | http://localhost:3001 | Owner, managers, cashiers: POS, stock, vendors, expenses, P&L, installments, cameras |

## Look and feel
Both sites follow the [Dhoondlai](https://github.com/Dhoondlai/frontend) frontend style: white pages with soft gray bands, Inter, a yellow 500→600 gradient for headings and main buttons, rounded-xl cards with a thin border that lift on hover, and [lucide](https://lucide.dev) icons. The shared tokens and utility classes (`card`, `btn-primary`, `pill-*`, `icon-chip`, `text-gradient`) live in `packages/ui/src/theme.css`.

**Product photos.** Real photos for the original sample products (3 to 4 per product where the source has them) are listed by SKU in `packages/ui/src/media.ts`, with the page each set came from (PriceOye, LG, Panasonic, Haier, Sony and Powerhouse Express). They load straight from those sites, so the shop needs internet to show them; without it, or if a photo moves, the product shows its emoji placeholder instead. To use your own photos, put files in `apps/shop/public/products/` and point the SKU at `/products/<file>.jpg`, or store a full image URL in the product's `image` column, which always wins. Check you have the right to use each photo before going live: your own photos or the brands' official reseller images are the safe choice.

## Catalogue and the web importer
The sample data has 193 products in 11 top-level categories. One of them is **Computer parts**, with 10 subcategories: processors, graphics cards, motherboards, RAM, SSD and storage, power supplies, PC cases, CPU coolers, monitors, and keyboards and mice.
- `packages/db/src/catalog.ts`: categories and the original 35 products.
- `packages/db/src/catalog-web.ts`: 158 real products with their retailer photos and prices. They come from TechMatched and RB Tech N Games (two of the PC shops [Dhoondlai](https://github.com/Dhoondlai/scrapers) compares), Powerhouse Express and Surmawala.
- `pnpm db:products` adds any of those that are missing to an existing database, without wiping it.
- `pnpm db:import-web` (`packages/db/src/import-web.ts`) pulls **every** product the 10 shops in `web-sources.ts` list in their public WooCommerce or Shopify feeds. It sorts each product into a category, skips used, refurbished and open-box items and bundles, and adds the new ones. It checks robots.txt first and waits between requests. Use `--dry-run` to preview. Shops that block automated access or watermark their photos are left out (see the list in `web-sources.ts`).

Price comparison: shoppers tick **Compare price** on any two products in the same category, or open `/compare`.

## Tech stack
- **TypeScript** everywhere, **Next.js 16** (App Router, Server Actions, Turbopack) and **React 19**
- **Tailwind CSS 4** with shared design tokens (`packages/ui/src/theme.css`)
- **PostgreSQL 16** through **Drizzle ORM**. Every store-specific table has `store_id`, so a new store is just a form in the admin.
- **Recharts** for charts, **Motion** for animations, **jose** for signed login sessions, **qrcode** for FBR receipt QR codes
- **Docker Compose** with Postgres, both sites, Caddy (automatic HTTPS), a MediaMTX camera relay and a scheduler for FBR retries

```
apps/shop        customer website
apps/admin       owner / staff website
packages/core    business rules: installment maths (30% rule), money, FBR, payments, sessions
packages/db      database schema, shared queries and services, sample-data seed
packages/ui      shared design tokens and small components
deploy/          Caddyfile (domains, HTTPS) and mediamtx.yml (cameras)
```

## Run it on a computer (development)
Requirements: Node 22+, pnpm 10 (`corepack enable`), PostgreSQL 16.

```bash
cp .env.example .env          # then set DATABASE_URL and a long AUTH_SECRET
pnpm install
pnpm db:push                  # creates the tables
pnpm db:seed                  # optional sample data: 3 Lahore stores, 4 months of history (wipes the database)
pnpm dev                      # shop on :3000, admin on :3001
pnpm db:products              # or: add the bundled catalogue to an existing database (keeps your data)
pnpm db:import-web --dry-run  # preview what the web importer would add from other shops
pnpm test                     # installment engine and importer tests
```

### Sample logins (only after `pnpm db:seed`)
| Site | Login | Password | Sees |
|---|---|---|---|
| Admin | owner@yourstore.pk | owner1234 | Everything, all stores |
| Admin | sara@yourstore.pk | staff1234 | Manager, Gulberg |
| Admin | imran@yourstore.pk | staff1234 | Manager, DHA Phase 5 + Johar Town |
| Admin | ayesha@yourstore.pk | staff1234 | Cashier, Gulberg (POS, stock view, expenses, collections) |
| Shop | 03001234567 | customer1234 | Customer "Hira Malik" with installment plans |

**Change or delete these accounts before going live.**

## Host it on your own laptop
See [deploy/laptop/GUIDE.md](deploy/laptop/GUIDE.md) for a step-by-step guide (Windows or Ubuntu, Cloudflare Tunnel links, nightly backups to a second drive).

## Put it on a server (production)
1. Get a Linux VPS (2 vCPU / 4 GB RAM is enough to start) with Docker installed.
2. Copy this folder to the server and create `.env` from `.env.example`. Set strong values for `POSTGRES_PASSWORD`, `AUTH_SECRET`, `CRON_SECRET`, `CAMERA_SIGNING_SECRET` and `CAMERA_PUBLISH_PASS` (`openssl rand -hex 32`).
3. Put your domains in `deploy/Caddyfile` and point their DNS at the server.
4. `docker compose up -d --build`. The `migrate` service creates the tables, then both sites start. Caddy gets HTTPS certificates by itself.
5. Create the real owner account. Either load the sample data once (`docker compose run --rm -e SEED_CONFIRM=wipe-and-load-sample-data migrate pnpm db:seed`), sign in, add your real staff on **Staff & roles** and disable the samples, or insert the owner with SQL.

Health checks: `/api/health` on both sites.

### Going live with real services
| Area | Test mode (default) | To go live |
|---|---|---|
| Online payments | `PAYMENT_PROVIDER=mock`: every payment succeeds | Sign up with PayFast (APPS), then set `PAYMENT_PROVIDER=payfast` and its keys. The hosted-checkout call in `packages/core/src/server.ts` (`startOnlinePayment`) is a marked stub until PayFast gives you merchant credentials and their current API docs. |
| FBR invoicing | `FBR_MODE=mock`: fake FBR numbers | Register each counter in FBR IRIS to get POS IDs, enter them on **Stores**, set `FBR_MODE=live`, `FBR_API_URL` and `FBR_TOKEN`. Failed sends are kept and retried every 5 minutes, so a sale never waits on FBR. |
| Cameras | Demo tiles | In each store put a small box (Raspberry Pi or mini PC) running go2rtc that reads the DVR/NVR and publishes `rtsp://storebox:PASS@mediamtx:8554/<stream key>` over Tailscale/WireGuard. Set `CAMERA_RELAY_URL=https://cams.yourdomain`. Stream keys are listed per camera (e.g. `gul-1`). Viewers get 5-minute signed links, and every view is logged. |

## What each site does
**Shop**: home with best sellers by real sales, category and store filters, product page with a live installment plan builder (it cannot go below 30%), stock per store, cart, checkout (pay in full or installments with CNIC + guarantor), receipt with FBR number and QR, and a "My installments" page with the schedule and Pay now.

**Admin** (what each person sees depends on role and store):
- Overview: KPIs, sales by store, store comparison, and a "needs your attention" list
- Point of sale: barcode or search, serial numbers, customer lookup, full or installment sales, printable 80 mm receipt with the FBR QR. Cashiers can give at most 5% discount.
- Sales: daily, monthly and yearly views, payment mix, FBR status and retry
- Stock: per-store levels, reorder flags and count adjustments
- Transfers between stores
- Vendors: city, main company, materials, cash/credit terms, paid and due amounts, purchases with year of manufacture and warranty, vendor payments
- Expenses: daily expenses plus monthly rent, bills and salaries with paid/late status
- Profit & Loss statement with fast and slow movers
- Installments: overdue, this week, active and done tabs; 12-block schedule; payments; WhatsApp, call and note follow-ups; bulk reminders
- Also: Customers, Returns (refund + restock), Cameras, Audit log, Stores (add store #4…#N), Staff & roles, Settings

## Safety built in
- The 30% minimum is checked in the shared engine **and** by a database CHECK constraint
- Stock rows are locked during a sale, so two tills cannot sell the last unit twice
- Invoice, plan and PO numbers come from database sequences
- Role and store checks run on every page and every server action, not only in the menu
- Passwords are hashed with scrypt. Sessions are signed, httpOnly cookies. Admin login slows down after 5 wrong tries.
- Every sale, discount, stock change, payment and login goes to the audit log
- The seed script refuses to run in production unless you explicitly confirm

## Open-source projects used as references
These are design and pattern references (UI built with Tailwind in the same style), except where marked as used directly.
1. vercel/commerce: product grid, cart, search
2. medusajs/nextjs-starter-medusa: checkout steps, account pages
3. saleor/storefront: product page layout
4. Blazity/enterprise-commerce: search and category browsing
5. shadcn-ui/ui: component styles (buttons, inputs, tables, dialogs)
6. satnaing/shadcn-admin: admin sidebar and layout
7. Kiranism/next-shadcn-dashboard-starter: dashboard cards and data tables
8. tremorlabs/tremor: KPI cards and sparklines
9. TanStack/table: table patterns (selectable installments list)
10. opensourcepos/opensourcepos: POS flow
11. blakeblackshear/frigate: camera wall
12. AlexxIT/go2rtc: store camera box (used directly in deployment)
13. bluenviron/mediamtx: camera relay (used directly in deployment)
14. motiondivision/motion: animations (used directly)
15. recharts/recharts: charts (used directly)
