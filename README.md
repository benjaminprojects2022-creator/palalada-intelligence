# Palalada Intelligence

Management and shareholder reporting for Palalada Bali (Sira Village, Grand Outlet Bali). Built around the data Palalada has today; every KPI shows whether it is Available, Partial, Not available or Pending input, and missing values are never shown as zero.

## Status: prototype v0.3

| Area | State |
| --- | --- |
| Design system (terracotta, gold, cream; liquid-glass panels; Source Serif 4 / Source Sans 3) | Done |
| Sidebar with 16 modules, collapsible, drawer on tablet and phone (HR and Issues & Actions removed) | Done |
| Sales Summary, Executive, Financial, Sales, Menu Engineering, F&B Cost, Inventory & Purchasing, Operational, Marketing, Monthly Report, Shareholder Report, Annual, Data Completeness | Working on real Aug–Nov 2026 data |
| Guest Experience, Data Import Center, System Settings | Need manager input or the Phase 4 database; no placeholder figures |
| Data storage | Prototype: cleaned data bundled as JSON in `src/data/`. Phase 4 moves it to Cloudflare D1 with imports |
| Sign-in and roles | Not built yet (Phase 4: Cloudflare Access + server-side role checks). Until then keep the site behind Cloudflare Access or share the link privately |

## Data in `src/data/`

Cleaned from the iSeller POS exports and outlet reports, 1 Aug – 30 Nov 2026: monthly totals, daily sales, paid bills (no customer names), product sales, hourly sales, payment mix, recipe cost (HPP), purchasing totals, stock-in, waste and control notes. Suppliers, petty cash, consignment, reservations (counts only), discount codes and stock counts are built by `python3 scripts/prep/prep_extra.py <uploads> src/data`; no guest or staff names are written out.

PB1 tax, service charge, labour, utilities, rent and profit are handled by Finance and are deliberately not part of this app.

## Build

```
npm install
npm run build      # writes dist/
```

The build uses esbuild (`scripts/build.mjs`): one JS bundle, one CSS file, and the static files in `public/`.

## Deploy on Cloudflare Pages (free plan)

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Choose this repository, branch `main`.
3. Build settings: Framework preset **None**, build command `npm run build`, output directory `dist`.
4. Save and deploy. Every push to `main` deploys a new version.
5. Before sharing the link: Zero Trust → Access → Applications → add the `*.pages.dev` address and allow only the team's email addresses.

## Calculation rules

- Net revenue = iSeller Penjualan Bersih (after discounts).
- Transactions = paid bills; Rp 0 and refunded bills excluded. Average check = net revenue ÷ transactions.
- Group bill = any single bill above Rp 3 juta incl. tax and service.
- F&B cost (recipe) = HPP × portions ÷ sales of items that have an HPP (theoretical cost, marked Partial).
- Purchasing = supplier invoices + petty cash.
- Completeness = Available 1, Partial 0,5, Not available / Pending 0; Not applicable left out.
