# Boba Tycoon 🧋

An idle-tycoon boba shop game: craft drinks at assembly-line stations, serve customers before their patience runs out, hire staff to automate, expand across SF → LA → NYC, and prestige into a franchise empire.

**Play it:** https://colhodm.github.io/Boba/

## Features

- **Active crafting loop** — Brew, Mix (slider precision mini-game), Shake (hold-timing mini-game), Toppings, Serve.
- **Customer system** — weighted order generation, patience bars, satisfaction (speed + accuracy), tips, VIPs, picky customers, 5-star shop rating that drives spawn rate.
- **Ingredient inventory** — stock counts, inflation-curve restock costs, storage upgrades.
- **Staff** — Barista, Shaker, Topper, Cashier, Cleaner; full staff = full automation of the active shop.
- **Equipment upgrades** — brew/shaker tiers, counter/storage/register/decor.
- **US map expansion** — SF, LA, NYC with distinct market configs (taste bias, spawn patterns incl. NYC bursts, patience, price ceilings, rent) and city-exclusive bases/toppings.
- **Geo-gated fancy equipment** — Tier 2–5 rigs unlocked by owning shops in specific cities.
- **Idle/offline earnings** — staffed shops earn while the tab is closed (8h cap), collect on return.
- **Prestige ("Franchise")** — reset for Boba Points, spend on a permanent perk tree (revenue, staff training, store archetypes, seed capital).

### Strategic layer (design doc v2)

- **Artisan identity & sourcing tiers** — Powdered (fast/cheap, craft capped at 50%), House-Made (default), Single-Origin (slow/pricey, craft floor). Satisfaction = speed + accuracy + craft.
- **SF neighborhood sub-map** — Mission (word-of-mouth), SOMA (lunch bursts + catering), Chinatown (tourist volume, heritage tips), Sunset (reputation-gated 4.0★, loyal regulars). LA/NYC on the US map.
- **Fresh inventory** — ingredient lots spoil, restocks are deliveries with lead times, bulk orders discount, burn-rate forecasting.
- **Menu curation** — limited featured slots (6→12 via Menu Board), local menu-fit score, off-menu penalty, menu change fee + cooldown.
- **Bulk/catering orders** — 8–20 drink batches with long patience; full batch pays 1.5x, partial pays pro-rata.
- **Rival chain "Pearl Palace"** — interest grows on unclaimed nodes, claims them at 100% (siphons 40% customers, +50% contest cost); market research pauses it; 4.0★+ shops win blocks back.
- **Dynamic pricing** — 0.8x–1.5x per-shop price slider vs. neighborhood demand elasticity.
- **Bank loans** — credit line from trailing revenue + rating; missed payments cost stars, rate step-ups, then equipment seizure; 2% early-payoff fee.
- **Player franchising** — hand nodes to franchisees for a fee + 8% royalties at 65% efficiency; training packages; buy-backs.
- **Leases & flagships** — month-to-month / 5-year / 30-year rent tradeoffs; 30-year grants a Flagship Corner Lot.
- **Equity & the board** — raise rounds at 8x trailing revenue; drop below 50% and the board can oust you (cash-out New Game+).

Time compression: 1 game hour = 1 real minute (spoilage, lead times, loan cycles, rival growth).

## Development

```bash
npm install
npm run dev      # dev server
npm run build    # typecheck + production build
npm run lint     # oxlint
```

Saves persist in `localStorage`. Deployed automatically to GitHub Pages on push to `main`.
