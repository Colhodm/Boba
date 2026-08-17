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

## Development

```bash
npm install
npm run dev      # dev server
npm run build    # typecheck + production build
npm run lint     # oxlint
```

Saves persist in `localStorage`. Deployed automatically to GitHub Pages on push to `main`.
