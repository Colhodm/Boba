import { create } from 'zustand';
import type {
  GameState, Shop, Customer, CraftState, DrinkOrder, CityId, StaffRole,
  UpgradeId, ToppingId, BaseId, IceLevel, SweetnessLevel, StationId,
} from './types';
import {
  BASES, TOPPINGS, CITIES, STAFF, UPGRADES, EQUIPMENT_TIERS, FRANCHISE_PERKS,
  INGREDIENT_DEFS, CUSTOMER_NAMES, CUSTOMER_EMOJIS, SWEETNESS_LEVELS, ICE_LEVELS,
  TIP_MULTIPLIER, MESS_THRESHOLD, BASE_SPAWN_INTERVAL, OFFLINE_CAP_SECONDS,
  PRESTIGE_LEVEL_REQ, PRESTIGE_CASH_REQ, SEED_CASH, MAX_SHOPS_TOTAL, MAX_SHOPS_PER_CITY,
  SHOP_NAMES, xpToNextLevel, staffCost, upgradeCost, restockCost, cityShopCost,
} from './data';

const SAVE_KEY = 'boba-tycoon-save-v1';

function makeIngredients(): Shop['ingredients'] {
  const out: Shop['ingredients'] = {};
  for (const d of INGREDIENT_DEFS) out[d.id] = { stock: d.startStock, restocks: 0 };
  return out;
}

function makeShop(id: number, cityId: CityId, indexInCity: number): Shop {
  return {
    id,
    cityId,
    name: SHOP_NAMES[cityId][indexInCity] ?? `Shop ${indexInCity + 1}`,
    ingredients: makeIngredients(),
    staff: { barista: 0, shaker: 0, topper: 0, cashier: 0, cleaner: 0 },
    upgrades: { brew_tier: 0, shaker_tier: 0, counter: 0, storage: 0, register: 0, decor: 0 },
    equipmentTiers: [],
    dirtyStations: [],
    drinksSinceClean: 0,
    ratingSum: 4,
    ratingCount: 1,
  };
}

function freshState(carry?: Partial<Pick<GameState, 'pearls' | 'bp' | 'xp' | 'level' | 'lifetimeCash' | 'prestigeCount' | 'franchisePerks'>>): GameState {
  const perks = carry?.franchisePerks ?? {};
  return {
    cash: SEED_CASH + 500 * (perks['seed_capital'] ?? 0),
    pearls: carry?.pearls ?? 0,
    bp: carry?.bp ?? 0,
    xp: carry?.xp ?? 0,
    level: carry?.level ?? 1,
    lifetimeCash: carry?.lifetimeCash ?? 0,
    prestigeCount: carry?.prestigeCount ?? 0,
    shops: [makeShop(1, 'sf', 0)],
    activeShopId: 1,
    unlockedCities: ['sf'],
    franchisePerks: perks,
    customers: [],
    craft: null,
    walkAways: 0,
    drinksServed: 0,
    lastSeen: Date.now(),
    lastRentAt: Date.now(),
    nextCustomerId: 1,
    nextShopId: 2,
    spawnTimer: 5,
    burstQueue: 0,
    offlineEarnings: null,
    log: ['Welcome to Boba Tycoon! Serve customers before their patience runs out.'],
  };
}

// ---------- helpers ----------

export function cityOf(shop: Shop) {
  return CITIES.find((c) => c.id === shop.cityId)!;
}

export function shopRating(shop: Shop): number {
  return shop.ratingSum / Math.max(1, shop.ratingCount);
}

export function unlockedBases(state: GameState): BaseId[] {
  return BASES.filter((b) => {
    if (b.unlockLevel > state.level) return false;
    if (b.exclusiveCity) {
      if (!state.unlockedCities.includes(b.exclusiveCity)) return false;
      if (b.id === 'uji_matcha' && !state.shops.some((s) => s.equipmentTiers.includes(2))) return false;
    }
    return true;
  }).map((b) => b.id);
}

export function unlockedToppings(state: GameState): ToppingId[] {
  return TOPPINGS.filter((t) => {
    if (t.unlockLevel > state.level) return false;
    if (t.exclusiveCity && !state.unlockedCities.includes(t.exclusiveCity)) return false;
    if (t.id === 'glitter_boba' && !state.shops.some((s) => s.equipmentTiers.includes(3))) return false;
    return true;
  }).map((t) => t.id);
}

function ingredientsForOrder(order: DrinkOrder): Record<string, number> {
  const need: Record<string, number> = { tea: 1, milk: 1, sugar: order.sweetness > 0 ? 1 : 0, ice: order.ice !== 'none' ? 1 : 0 };
  for (const t of order.toppings) need[t] = (need[t] ?? 0) + 1;
  return need;
}

export function hasIngredientsFor(shop: Shop, order: DrinkOrder): boolean {
  const need = ingredientsForOrder(order);
  return Object.entries(need).every(([id, n]) => n === 0 || (shop.ingredients[id]?.stock ?? 0) >= n);
}

function consumeIngredients(shop: Shop, order: DrinkOrder) {
  const need = ingredientsForOrder(order);
  for (const [id, n] of Object.entries(need)) {
    if (n > 0 && shop.ingredients[id]) shop.ingredients[id].stock = Math.max(0, shop.ingredients[id].stock - n);
  }
}

export function basePrice(order: DrinkOrder, shop: Shop, state: GameState): number {
  const base = BASES.find((b) => b.id === order.base)!;
  let price = base.price;
  for (const t of order.toppings) price += TOPPINGS.find((d) => d.id === t)!.priceAdd;
  price *= cityOf(shop).priceCeilingMultiplier;
  if ((state.franchisePerks['airport_kiosk'] ?? 0) > 0) price *= 1.25;
  return price;
}

export function globalRevenueMultiplier(state: GameState): number {
  let m = 1 + 0.01 * (state.franchisePerks['global_revenue'] ?? 0);
  if (state.shops.some((s) => s.equipmentTiers.includes(5))) m *= 1.10;
  return m;
}

export function tipMultiplier(shop: Shop, state: GameState): number {
  let m = TIP_MULTIPLIER + 0.02 * shop.upgrades.decor;
  if ((state.franchisePerks['night_market'] ?? 0) > 0) m *= 1.10;
  return m;
}

export function staffEfficiencyBase(state: GameState): number {
  return 0.70 + 0.05 * (state.franchisePerks['staff_floor'] ?? 0);
}

export function maxQueue(shop: Shop): number {
  return 3 + Math.floor(shop.upgrades.counter / 2) + shop.upgrades.counter; // +1 per tier per spec; keep floor bonus mild
}

export function patienceWindow(shop: Shop, state: GameState): number {
  const city = cityOf(shop);
  let w = Math.max(25, city.patienceWindowSeconds - Math.max(0, state.level - 1) * 0.3);
  if ((state.franchisePerks['airport_kiosk'] ?? 0) > 0) w *= 0.8;
  return w;
}

export function spawnInterval(shop: Shop, state: GameState): number {
  const city = cityOf(shop);
  const rating = shopRating(shop);
  let interval = (BASE_SPAWN_INTERVAL / (1 + 0.1 * state.level)) * city.spawnIntervalMultiplier;
  interval *= 1 - 0.06 * (rating - 3); // better rating → more visitors
  if ((state.franchisePerks['mall_kiosk'] ?? 0) > 0) interval /= 1.15;
  return Math.max(4, interval);
}

function pickWeighted<T>(items: T[], weight: (t: T) => number): T {
  const total = items.reduce((s, i) => s + weight(i), 0);
  let r = Math.random() * total;
  for (const i of items) {
    r -= weight(i);
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

function generateOrder(state: GameState, shop: Shop): DrinkOrder {
  const city = cityOf(shop);
  const bases = unlockedBases(state);
  const base = pickWeighted(bases, (b) => city.tasteBias[b] ?? 1);
  const sweetness = SWEETNESS_LEVELS[Math.floor(Math.random() * SWEETNESS_LEVELS.length)];
  const ice = ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)];
  let maxToppings = 0;
  if (state.level >= 16) maxToppings = 1 + Math.floor(Math.random() * 3);
  else if (state.level >= 6) maxToppings = Math.floor(Math.random() * 2);
  const available = unlockedToppings(state).filter((t) => {
    const def = TOPPINGS.find((d) => d.id === t)!;
    return !def.exclusiveCity || def.exclusiveCity === city.id;
  });
  const toppings: ToppingId[] = [];
  const pool = [...available];
  while (toppings.length < maxToppings && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    toppings.push(pool.splice(idx, 1)[0]);
  }
  const picky = state.level >= 16 && Math.random() < 0.15;
  return { base, sweetness, ice, toppings, picky };
}

function makeCustomer(state: GameState, shop: Shop): Customer {
  const order = generateOrder(state, shop);
  const window = patienceWindow(shop, state);
  const vip = Math.random() < 0.01;
  const photogenic = shop.cityId === 'la' && Math.random() < 0.25;
  return {
    id: state.nextCustomerId,
    name: CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)],
    emoji: vip ? '🤩' : CUSTOMER_EMOJIS[Math.floor(Math.random() * CUSTOMER_EMOJIS.length)],
    order,
    patience: window,
    maxPatience: window,
    vip,
    photogenic,
  };
}

export function idleRatePerSecond(shop: Shop, state: GameState): number {
  const hired = STAFF.filter((s) => shop.staff[s.role] > 0);
  if (hired.length === 0) return 0;
  const effBase = staffEfficiencyBase(state);
  const eff = hired.reduce((sum, s) => sum + Math.min(1, effBase + 0.05 * (shop.staff[s.role] - 1)), 0) / STAFF.length;
  const bases = unlockedBases(state).map((id) => BASES.find((b) => b.id === id)!);
  const avgValue = bases.reduce((s, b) => s + b.price, 0) / bases.length * cityOf(shop).priceCeilingMultiplier * 1.15; // toppings/tips approx
  const avgIdlePrep = bases.reduce((s, b) => s + b.idlePrepTime, 0) / bases.length;
  return (avgValue / avgIdlePrep) * eff * globalRevenueMultiplier(state);
}

function grantXpAndCash(state: GameState, cash: number, xp: number) {
  state.cash += cash;
  state.lifetimeCash += cash;
  state.xp += xp;
  while (state.xp >= xpToNextLevel(state.level)) {
    state.xp -= xpToNextLevel(state.level);
    state.level += 1;
    state.log.unshift(`⬆️ Level up! Now level ${state.level}.`);
  }
}

function computeSatisfaction(customer: Customer, craft: CraftState, shop: Shop): number {
  const half = customer.maxPatience * 0.5;
  const elapsed = customer.maxPatience - customer.patience;
  let speed: number;
  if (elapsed <= half) speed = 100;
  else speed = Math.max(40, 100 - (60 * (elapsed - half)) / half);
  let accuracy = 100;
  if (craft.sweetnessSet !== customer.order.sweetness) accuracy -= 20;
  if (craft.iceSet !== customer.order.ice) accuracy -= 20;
  for (const t of customer.order.toppings) if (!craft.toppingsAdded.includes(t)) accuracy -= 20;
  for (const t of craft.toppingsAdded) if (!customer.order.toppings.includes(t)) accuracy -= 20;
  accuracy = Math.max(20, accuracy);
  // mini-game quality shifts accuracy
  const quality = (craft.mixAccuracy + craft.shakeAccuracy) / 2; // 0..1
  accuracy = Math.max(20, accuracy * (0.7 + 0.3 * quality));
  if (shop.equipmentTiers.includes(2)) accuracy = Math.min(100, accuracy + 15); // artisan brewer quality floor
  return Math.min(100, (speed + accuracy) / 2);
}

function serveDrink(state: GameState, shop: Shop, customer: Customer, craft: CraftState) {
  const satisfaction = computeSatisfaction(customer, craft, shop);
  let price = basePrice(customer.order, shop, state);
  let tip = price * (satisfaction / 100) * tipMultiplier(shop, state);
  if (customer.photogenic && craft.toppingsAdded.includes('glitter_boba')) tip *= 1.25;
  if (customer.order.picky && satisfaction >= 95) tip *= 1.5;
  let payout = (price + tip) * globalRevenueMultiplier(state);
  if (customer.vip) payout *= 5;
  grantXpAndCash(state, payout, 10 + 2 * craft.toppingsAdded.length);
  shop.ratingSum += satisfaction / 20; // 0..5 stars
  shop.ratingCount += 1;
  if (shop.ratingCount > 50) { shop.ratingSum *= 50 / shop.ratingCount; shop.ratingCount = 50; }
  state.drinksServed += 1;
  if (Math.random() < 0.02) { state.pearls += 1; state.log.unshift('💎 A rare customer left a Pearl!'); }
  shop.drinksSinceClean += 1;
  if (shop.staff.cleaner > 0) {
    shop.dirtyStations = [];
    shop.drinksSinceClean = 0;
  } else if (shop.drinksSinceClean >= MESS_THRESHOLD) {
    const stations: StationId[] = ['brew', 'mix', 'shake', 'topping', 'serve'];
    const clean = stations.filter((s) => !shop.dirtyStations.includes(s));
    if (clean.length > 0) {
      shop.dirtyStations.push(clean[Math.floor(Math.random() * clean.length)]);
      state.log.unshift('🧽 A station got dirty! Tap it to clean (or hire a Cleaner).');
    }
    shop.drinksSinceClean = 0;
  }
  state.log.unshift(`${customer.emoji} ${customer.name} paid $${payout.toFixed(2)} (${Math.round(satisfaction)}% happy)${customer.vip ? ' — VIP 5x!' : ''}`);
  state.log = state.log.slice(0, 8);
}

function dirtySlowdown(shop: Shop, station: StationId): number {
  return shop.dirtyStations.includes(station) ? 1.2 : 1;
}

export function brewTimeFor(base: BaseId, shop: Shop): number {
  const def = BASES.find((b) => b.id === base)!;
  let t = def.prepTime * Math.pow(0.9, shop.upgrades.brew_tier);
  if (shop.equipmentTiers.includes(3) && (base === 'fruit_tea' || base === 'strawberry_basil')) t *= 0.8;
  return t * dirtySlowdown(shop, 'brew');
}

export function shakeWindow(shop: Shop): number {
  return 0.3 + 0.1 * shop.upgrades.shaker_tier;
}

// ---------- store ----------

interface Actions {
  tick: (dt: number) => void;
  startCraft: (customerId: number) => void;
  lockMix: (sweetness: SweetnessLevel, ice: IceLevel, sliderAccuracy: number) => void;
  finishShake: (accuracy: number) => void;
  addTopping: (t: ToppingId) => void;
  finishToppings: () => void;
  serve: () => void;
  cancelCraft: () => void;
  cleanStation: (s: StationId) => void;
  restock: (ingredientId: string) => void;
  hireStaff: (role: StaffRole) => void;
  buyUpgrade: (id: UpgradeId) => void;
  buyEquipment: (tier: number) => void;
  unlockCity: (cityId: CityId) => void;
  buyShopInCity: (cityId: CityId) => void;
  flyTo: (shopId: number) => void;
  prestige: () => void;
  buyPerk: (id: string) => void;
  collectOffline: () => void;
  save: () => void;
  hardReset: () => void;
}

export type Store = GameState & Actions;

function loadSaved(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    const fresh = freshState();
    const state: GameState = { ...fresh, ...parsed, craft: null, customers: [], offlineEarnings: null };
    // offline earnings
    const offlineSeconds = Math.min(Math.max(0, (Date.now() - (parsed.lastSeen ?? Date.now())) / 1000), OFFLINE_CAP_SECONDS);
    if (offlineSeconds > 60) {
      let revenue = 0;
      for (const shop of state.shops) revenue += idleRatePerSecond(shop, state) * offlineSeconds;
      if (revenue > 0) state.offlineEarnings = revenue;
    }
    state.lastSeen = Date.now();
    state.lastRentAt = Date.now();
    return state;
  } catch {
    return null;
  }
}

export const useGame = create<Store>((set, get) => {
  const initial = loadSaved() ?? freshState();

  function update(fn: (s: GameState) => void) {
    const s = structuredCloneState(get());
    fn(s);
    set(s);
  }

  function structuredCloneState(s: Store): GameState {
    return {
      cash: s.cash, pearls: s.pearls, bp: s.bp, xp: s.xp, level: s.level,
      lifetimeCash: s.lifetimeCash, prestigeCount: s.prestigeCount,
      shops: s.shops.map((sh) => ({
        ...sh,
        ingredients: Object.fromEntries(Object.entries(sh.ingredients).map(([k, v]) => [k, { ...v }])),
        staff: { ...sh.staff }, upgrades: { ...sh.upgrades },
        equipmentTiers: [...sh.equipmentTiers], dirtyStations: [...sh.dirtyStations],
      })),
      activeShopId: s.activeShopId, unlockedCities: [...s.unlockedCities],
      franchisePerks: { ...s.franchisePerks },
      customers: s.customers.map((c) => ({ ...c, order: { ...c.order, toppings: [...c.order.toppings] } })),
      craft: s.craft ? { ...s.craft, toppingsAdded: [...s.craft.toppingsAdded] } : null,
      walkAways: s.walkAways, drinksServed: s.drinksServed,
      lastSeen: s.lastSeen, lastRentAt: s.lastRentAt,
      nextCustomerId: s.nextCustomerId, nextShopId: s.nextShopId,
      spawnTimer: s.spawnTimer, burstQueue: s.burstQueue,
      offlineEarnings: s.offlineEarnings, log: [...s.log],
    };
  }

  return {
    ...initial,

    tick: (dt) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const city = cityOf(active);

      // customer spawning (active shop)
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        if (s.customers.length < maxQueue(active)) {
          s.customers.push(makeCustomer(s, active));
          s.nextCustomerId += 1;
        } else {
          s.walkAways += 1;
        }
        if (city.spawnPattern === 'burst') {
          if (s.burstQueue > 0) {
            s.burstQueue -= 1;
            s.spawnTimer = 1.5 + Math.random() * 2;
          } else if (Math.random() < 0.4) {
            s.burstQueue = 2 + Math.floor(Math.random() * 3);
            s.spawnTimer = 1.5;
          } else {
            s.spawnTimer = spawnInterval(active, s) * 1.8;
          }
        } else {
          s.spawnTimer = spawnInterval(active, s) * (0.7 + Math.random() * 0.6);
        }
      }

      // patience decay
      const expired: number[] = [];
      for (const c of s.customers) {
        c.patience -= dt;
        if (c.patience <= 0) expired.push(c.id);
      }
      if (expired.length > 0) {
        for (const id of expired) {
          const c = s.customers.find((x) => x.id === id)!;
          s.log.unshift(`😡 ${c.name} walked out!`);
          const shop = active;
          shop.ratingSum += 1; // 1-star review
          shop.ratingCount += 1;
        }
        s.log = s.log.slice(0, 8);
        s.walkAways += expired.length;
        s.customers = s.customers.filter((c) => !expired.includes(c.id));
        if (s.craft && expired.includes(s.craft.customerId)) s.craft = null;
      }

      // active craft: brew progress
      if (s.craft && s.craft.phase === 'brew') {
        s.craft.brewProgress += dt;
        if (s.craft.brewProgress >= s.craft.brewTime) s.craft.phase = 'mix';
      }

      // staff automation in active shop: if all core staff hired, auto-serve queue
      const effBase = staffEfficiencyBase(s);
      if (!s.craft && s.customers.length > 0 && active.staff.barista > 0 && active.staff.shaker > 0 && active.staff.topper > 0 && active.staff.cashier > 0) {
        // full-auto: process first customer at staff speed via accumulated timer stored on spawnTimer trick — instead approximate: probability per tick
        const c = s.customers[0];
        const base = BASES.find((b) => b.id === c.order.base)!;
        const eff = Math.min(1, effBase + 0.05 * (active.staff.barista - 1));
        const totalTime = (base.idlePrepTime + c.order.toppings.length * 1) / eff;
        // use customer's elapsed time as progress proxy
        const elapsed = c.maxPatience - c.patience;
        if (elapsed >= totalTime && hasIngredientsFor(active, c.order)) {
          consumeIngredients(active, c.order);
          const autoCraft: CraftState = {
            customerId: c.id, phase: 'serve', brewProgress: 0, brewTime: 0,
            sweetnessSet: c.order.sweetness, iceSet: c.order.ice,
            mixAccuracy: 0.9, shakeAccuracy: 1,
            toppingsAdded: [...c.order.toppings], startedAt: 0,
          };
          serveDrink(s, active, c, autoCraft);
          s.customers = s.customers.filter((x) => x.id !== c.id);
        }
      }

      // idle income from non-active shops
      for (const shop of s.shops) {
        if (shop.id === s.activeShopId) continue;
        const rate = idleRatePerSecond(shop, s);
        if (rate > 0) {
          s.cash += rate * dt;
          s.lifetimeCash += rate * dt;
        }
      }

      // rent (per owned city, hourly, prorated per tick)
      const ownedCities = new Set(s.shops.map((sh) => sh.cityId));
      let rentPerHour = 0;
      for (const cid of ownedCities) rentPerHour += CITIES.find((c) => c.id === cid)!.rentPerHour;
      const rentDue = (rentPerHour / 3600) * dt;
      if (s.cash >= rentDue) {
        s.cash -= rentDue;
      } else {
        // unpaid rent: soft rating penalty accumulates via lastRentAt cycle
        if (Date.now() - s.lastRentAt > 3600_000) {
          for (const shop of s.shops) { shop.ratingSum = Math.max(shop.ratingCount * 0.5, shop.ratingSum - 0.5 * shop.ratingCount); }
          s.lastRentAt = Date.now();
          s.log.unshift('🏚️ Rent unpaid — shop ratings dropped!');
        }
      }
      s.lastSeen = Date.now();
    }),

    startCraft: (customerId) => update((s) => {
      if (s.craft) return;
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const c = s.customers.find((x) => x.id === customerId);
      if (!c) return;
      if (!hasIngredientsFor(active, c.order)) {
        s.log.unshift('❌ Out of ingredients for that order — restock in the Supplies tab!');
        s.log = s.log.slice(0, 8);
        return;
      }
      consumeIngredients(active, c.order);
      const hasBarista = active.staff.barista > 0;
      const brewTime = brewTimeFor(c.order.base, active) * (hasBarista ? staffEfficiencyBase(s) : 1);
      s.craft = {
        customerId, phase: 'brew', brewProgress: 0, brewTime,
        sweetnessSet: null, iceSet: null, mixAccuracy: 0.5, shakeAccuracy: 0.5,
        toppingsAdded: [], startedAt: Date.now(),
      };
    }),

    lockMix: (sweetness, ice, sliderAccuracy) => update((s) => {
      if (!s.craft || s.craft.phase !== 'mix') return;
      s.craft.sweetnessSet = sweetness;
      s.craft.iceSet = ice;
      s.craft.mixAccuracy = sliderAccuracy;
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      if (active.staff.shaker > 0) {
        s.craft.shakeAccuracy = 1;
        s.craft.phase = 'topping';
        const c = s.customers.find((x) => x.id === s.craft!.customerId);
        if (c && c.order.toppings.length === 0) s.craft.phase = 'serve';
      } else {
        s.craft.phase = 'shake';
      }
    }),

    finishShake: (accuracy) => update((s) => {
      if (!s.craft || s.craft.phase !== 'shake') return;
      s.craft.shakeAccuracy = accuracy;
      const c = s.customers.find((x) => x.id === s.craft!.customerId);
      s.craft.phase = c && c.order.toppings.length > 0 ? 'topping' : 'serve';
    }),

    addTopping: (t) => update((s) => {
      if (!s.craft || s.craft.phase !== 'topping') return;
      if (s.craft.toppingsAdded.length >= 3) return;
      if (!s.craft.toppingsAdded.includes(t)) s.craft.toppingsAdded.push(t);
    }),

    finishToppings: () => update((s) => {
      if (!s.craft || s.craft.phase !== 'topping') return;
      s.craft.phase = 'serve';
    }),

    serve: () => update((s) => {
      if (!s.craft || s.craft.phase !== 'serve') return;
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const c = s.customers.find((x) => x.id === s.craft!.customerId);
      if (c) {
        serveDrink(s, active, c, s.craft);
        s.customers = s.customers.filter((x) => x.id !== c.id);
      }
      s.craft = null;
    }),

    cancelCraft: () => update((s) => { s.craft = null; }),

    cleanStation: (st) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      active.dirtyStations = active.dirtyStations.filter((x) => x !== st);
    }),

    restock: (ingredientId) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const def = INGREDIENT_DEFS.find((d) => d.id === ingredientId)!;
      const ing = active.ingredients[ingredientId];
      const cost = restockCost(def.baseRestockCost, ing.restocks, active.upgrades.storage);
      if (s.cash < cost) return;
      const cap = def.startStock + 50 + 50 * active.upgrades.storage;
      s.cash -= cost;
      ing.stock = Math.min(cap, ing.stock + def.restockAmount);
      ing.restocks += 1;
    }),

    hireStaff: (role) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const def = STAFF.find((d) => d.role === role)!;
      const lvl = active.staff[role];
      if (lvl >= def.maxLevel) return;
      const cost = staffCost(def, lvl);
      if (s.cash < cost) return;
      s.cash -= cost;
      active.staff[role] = lvl + 1;
      s.log.unshift(lvl === 0 ? `${def.emoji} Hired a ${def.name}!` : `${def.emoji} ${def.name} upgraded to Lv ${lvl + 1}.`);
      s.log = s.log.slice(0, 8);
    }),

    buyUpgrade: (id) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const def = UPGRADES.find((d) => d.id === id)!;
      const tier = active.upgrades[id];
      if (tier >= def.maxTier) return;
      const cost = upgradeCost(def, tier);
      if (s.cash < cost) return;
      s.cash -= cost;
      active.upgrades[id] = tier + 1;
    }),

    buyEquipment: (tier) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const def = EQUIPMENT_TIERS.find((d) => d.tier === tier)!;
      if (active.equipmentTiers.includes(tier)) return;
      const owned = new Set(s.shops.map((sh) => sh.cityId));
      if (def.requiresCity && !owned.has(def.requiresCity)) return;
      if (def.requiresAllCities && !(owned.has('sf') && owned.has('la') && owned.has('nyc'))) return;
      if (def.requiredShopLevel && s.level < def.requiredShopLevel) return;
      if (s.cash < def.cost) return;
      s.cash -= def.cost;
      active.equipmentTiers.push(tier);
      s.log.unshift(`${def.emoji} Installed ${def.name}!`);
      s.log = s.log.slice(0, 8);
    }),

    unlockCity: (cityId) => update((s) => {
      const def = CITIES.find((c) => c.id === cityId)!;
      if (s.unlockedCities.includes(cityId)) return;
      if (s.level < def.requiredLevel) return;
      if (def.requiresCity && !s.unlockedCities.includes(def.requiresCity)) return;
      if (s.cash < def.unlockCost) return;
      if (s.shops.length >= MAX_SHOPS_TOTAL) return;
      s.cash -= def.unlockCost;
      s.unlockedCities.push(cityId);
      s.shops.push(makeShop(s.nextShopId, cityId, 0));
      s.nextShopId += 1;
      s.log.unshift(`${def.emoji} Opened your first shop in ${def.name}!`);
      s.log = s.log.slice(0, 8);
    }),

    buyShopInCity: (cityId) => update((s) => {
      if (!s.unlockedCities.includes(cityId)) return;
      const inCity = s.shops.filter((sh) => sh.cityId === cityId).length;
      if (inCity >= MAX_SHOPS_PER_CITY || s.shops.length >= MAX_SHOPS_TOTAL) return;
      const cost = cityShopCost(inCity);
      if (s.cash < cost) return;
      s.cash -= cost;
      s.shops.push(makeShop(s.nextShopId, cityId, inCity));
      s.nextShopId += 1;
    }),

    flyTo: (shopId) => update((s) => {
      if (!s.shops.some((sh) => sh.id === shopId)) return;
      s.activeShopId = shopId;
      s.customers = [];
      s.craft = null;
      s.spawnTimer = 3;
      s.burstQueue = 0;
    }),

    prestige: () => update((s) => {
      if (s.level < PRESTIGE_LEVEL_REQ && s.cash < PRESTIGE_CASH_REQ) return;
      const earned = Math.floor(Math.sqrt(s.lifetimeCash / 1_000_000));
      if (earned < 1) return;
      const carried = {
        pearls: s.pearls,
        bp: s.bp + earned,
        xp: s.xp,
        level: s.level,
        lifetimeCash: s.lifetimeCash,
        prestigeCount: s.prestigeCount + 1,
        franchisePerks: s.franchisePerks,
      };
      const fresh = freshState(carried);
      fresh.log.unshift(`🏆 Franchised! Earned ${earned} Boba Points.`);
      Object.assign(s, fresh);
    }),

    buyPerk: (id) => update((s) => {
      const def = FRANCHISE_PERKS.find((p) => p.id === id)!;
      const lvl = s.franchisePerks[id] ?? 0;
      if (def.maxLevel > 0 && lvl >= def.maxLevel) return;
      if (s.bp < def.cost) return;
      s.bp -= def.cost;
      s.franchisePerks[id] = lvl + 1;
    }),

    collectOffline: () => update((s) => {
      if (s.offlineEarnings != null) {
        s.cash += s.offlineEarnings;
        s.lifetimeCash += s.offlineEarnings;
        s.offlineEarnings = null;
      }
    }),

    save: () => {
      const s = get();
      const snapshot = { ...s, lastSeen: Date.now() };
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(snapshot)) if (typeof v !== 'function') clean[k] = v;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(clean)); } catch { /* storage full/unavailable */ }
    },

    hardReset: () => {
      localStorage.removeItem(SAVE_KEY);
      set({ ...freshState() });
    },
  };
});
