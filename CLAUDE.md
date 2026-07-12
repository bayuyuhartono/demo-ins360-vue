# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A **client-pitch demo** of an omnichannel order dashboard (Jubelio-style) for an Insta360 distributor. Everything runs on hardcoded dummy data — there is no backend, no API, no router. It models the client's "Engine 360" flow: orders come in from marketplaces (Shopee, Tokopedia, TikTok Shop), Webstore, and offline/B2B channels (Sales, Konsinyasi, Authorized Dealer via Purchase Orders); the warehouse fulfills by Resi + IMEI.

**Localization:** UI copy is bilingual via the hand-rolled `src/i18n.ts` (no vue-i18n) — English default, Bahasa Indonesia via the EN|ID toggle in the topbar (persisted to localStorage as `demo-locale`). Never hardcode visible strings in components: add a key to both the `en` and `id` dictionaries (they're parity-checked by type) and call `t('key')` / `t('key', { params })`. Data values stay canonical Indonesian (`'Siap Kirim'`, `'Aman'`, `'Menunggu QC'`) and are translated at display time via namespaced keys (`status.*`, `sstate.*`, `pstatus.*`, `dostatus.*`, `cat.*`, `ctype.*`, `wh.*`, `funnel.*`, `reason.*`). Numbers use `fmtN()` and currency `formatRupiah`/`formatCompactRupiah` (both locale-aware: `Rp42,7 jt` id / `Rp42.7M` en). Navigation uses stable keys (`dashboard`, `orders`, `receiving`, …), not display names.

## Commands

```bash
npm run dev        # Vite dev server on http://localhost:5173
npm run build      # vue-tsc type check + production build — run this to verify changes
npm run preview    # serve the production build
```

There are no tests and no linter; `npm run build` (which type-checks) is the verification gate.

To visually verify a screen headlessly:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --hide-scrollbars --window-size=1440,1000 --screenshot=out.png --virtual-time-budget=6000 \
  http://localhost:5173
```

Navigation is state-based, so to screenshot a non-default screen, temporarily change
`const active = ref('Dashboard')` in `src/App.vue` (and revert afterwards). Same trick for
drawers: temporarily seed the page's `detail` ref.

## Architecture

**Navigation:** no vue-router. `src/App.vue` holds `active = ref('Dashboard')`; the sidebar
(`AppSidebar.vue`) emits `navigate`, and App.vue renders the matching page component via
`v-if`/`v-else-if`. Unbuilt menu items fall through to a "fase berikutnya" placeholder card.
To add a screen: create the page component, add a `v-else-if` branch and a `subtitles` entry
in App.vue (the menu item usually already exists in AppSidebar's `menu` array).

**Data layer (`src/data/`)** — the single source of truth; components never hardcode numbers:

- `orders.ts` — `Channel` union (7 channels) + `channelInitials`/`channelTypes` maps, ~27 dummy
  orders (`reactive` array) with per-line products, IMEI arrays on camera units, PO numbers on
  B2B orders, and an optional `packing` record (see `packing.ts`). `dailyOrders` (30-day
  trend), `channelTotals`, `needsAction` (a `computed`), and the `formatRupiah` /
  `formatCompactRupiah` helpers.
- `packing.ts` — Packing team worklist derived from `orders.ts`: `packingQueue` (Siap Kirim
  orders), `packedCount`/`skippedCount`/`avgPackingSeconds` (all `computed`, driven by each
  order's optional `packing` field). `PackingStation` walks one order through verify → record
  (simulated timer + a 3-beat checklist) or skip-with-reason → `markShipped` (sets
  `order.status = 'Dikirim'`). This is a **soft gate**: skipping requires picking a reason but
  never blocks shipping. Because `orders` is reactive, a completed packing immediately updates
  the Pesanan table, the Orders/Packing sidebar badges, and adds a "Rekaman Packing" section to
  that order's `OrderDrawer` — verify this cross-screen sync after touching any of the three.
- `products.ts` — product catalog (`reactive` array) with per-warehouse stock (`jkt` =
  Gudang Shenlong, `sby` = Gudang Surabaya, optional `rej` = Gudang Reject), plus derived
  helpers (`totalStock`, `available`, `stockState`, `inventoryValue` — a `computed`).
  `createProduct()` (used by the Add Product screen) unshifts a new product and returns
  it; `skuExists()` gates the form's submit button.
- `laporan.ts` — report data **derived from** `orders.ts` (daily revenue from daily orders,
  channel revenue scaled to sum exactly to `totalRevenue`), plus the Engine 360 fulfillment
  funnel and IMEI scan stats.
- `penerimaan.ts` — inbound receiving: DOs from the importir (Polaris) going through the QC
  Engine (per-line expected/scanned/passed/rejected + IMEI samples), `pendingQC` for the
  sidebar badge. Per-product QC rejects match the `rej` (Gudang Reject) stock in
  `products.ts` — 13 units total; keep them in sync.
- `claims.ts` — Service Center warranty claims. Builds an IMEI→sale registry from
  `orders.ts` product-line IMEIs (plus a few earlier sales); `checkWarranty(imei)` returns
  warranty info or null (grey market). Claims are reactive; `ClaimDrawer` is a read-only
  summary with a single "Process Claim" entry point into `ServiceProcessStation`, which
  drives the real operational flow through the 7 `ClaimStatus` stages: Klaim Diterima
  (intake checklist + physical condition) → Unit Diterima (start diagnosis) → Diagnosa
  (defect code + Tukar Baru/Repair/Ditolak decision) → Diproses (Tukar Baru: allocate
  replacement IMEI + confirm old unit routed to Gudang Reject; Repair: parts
  check/order/arrival → repair → 5-point post-repair QC checklist) → Dikirim (handover
  method + courier/AWB) → Selesai. Ditolak is a side branch with an SOP-driven paid-repair
  offer (`acceptPaidRepair`/`declinePaidRepair` in the station) that can loop back into
  Diproses. `partsAvailableFor()` is deterministic per claim id so demo replays are
  consistent. `DEMO_TODAY` (11 Jul 2026) anchors remaining-days math.

**Cross-screen consistency is deliberate and must be preserved:** `channelTotals` sums to the
`dailyOrders` total (5.527); the sidebar badge and the "Perlu diproses" stat both compute from
`needsAction`; order totals/item counts are computed from product lines (never stored); the
fulfillment funnel's "Pesanan masuk" equals the dashboard's "Pesanan hari ini" (248); Laporan
kontribusi percentages sum to 100%. When changing any number, keep these invariants.

**Component patterns (`src/components/`):** each menu screen is a `*Page.vue` composed of the
same building blocks — a `.card .toolbar` filter row, status tabs with count badges, a table
with row-click opening a `Teleport`-ed slide-in drawer, and a fixed bottom toast. Purely
cosmetic actions (e.g. "Ekspor") just show a toast; anything that models a real workflow
(QC scanning, warranty claims, packing) mutates the underlying `reactive` data directly —
check the relevant `src/data/*.ts` file before assuming a button is a no-op. The heavier
workflows follow a list → drawer → full-page "station" pattern: `PenerimaanPage` →
`DODrawer` → `QCScanStation`; `ServiceCenterPage` → `ClaimDrawer` → `ServiceProcessStation`;
`PackingPage` → `PackingStation` (no intermediate drawer — the station doubles as the detail
view since packing is single-purpose). Status pills, channel chips, and the toast are
duplicated per component by convention rather than extracted. Charts (`OrdersChart`,
`RevenueChart`, sparklines in `StatCard`) are hand-built inline SVG — single blue series,
area wash at 10% opacity, clean y-axis steps, hover crosshair + tooltip.

## Design system

Design tokens live in `src/style.css` `:root` — always use them, never raw hex in components.
Brand base colors: `--accent: #FFF200` (yellow — CTAs, active nav, badges; always with dark
`--ink` text, never as text color itself), `--bg: #F5F5F5`, `--soft: #D6E6F2` (chips, soft
fills), `--ink: #303841` (sidebar bg, text). Chart marks use `--chart: #2F6FA8` (validated for
contrast/CVD — the brand's light blue and yellow fail on white; don't chart with them). Status
pill colors are reserved (`--status-*`) and always render with a text label. Font is
Montserrat (Google Fonts, loaded in `index.html`). The sidebar logo is `assets/instalogo.svg`
(black fill) inverted via CSS filter.

Currency formats as `Rp467.000` (id-ID locale), compact as `Rp42,7 jt` / `Rp1,05 M`. Dummy
"today" is 11 Jul 2026.
