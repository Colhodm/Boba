import { create } from 'zustand';
import type {
  GameState, Shop, Customer, CraftState, DrinkOrder, NodeId, StaffRole,
  UpgradeId, ToppingId, BaseId, IceLevel, SweetnessLevel, StationId,
  IngredientState, SourcingTier, LeaseTerm, Loan,
} from './types';
import {
  BASES, TOPPINGS, NODES, NODE_ADJACENCY, STAFF, UPGRADES, EQUIPMENT_TIERS, FRANCHISE_PERKS,
  INGREDIENT_DEFS, CUSTOMER_NAMES, CUSTOMER_EMOJIS, SWEETNESS_LEVELS, ICE_LEVELS, SOURCING_TIERS, LEASES, LOAN_TERMS,
  TIP_MULTIPLIER, MESS_THRESHOLD, BASE_SPAWN_INTERVAL, OFFLINE_CAP_SECONDS,
  PRESTIGE_LEVEL_REQ, PRESTIGE_CASH_REQ, SEED_CASH, MAX_SHOPS_TOTAL, MAX_SHOPS_PER_NODE,
  BASE_MENU_SLOTS, MENU_CHANGE_COST, MENU_CHANGE_COOLDOWN_HOURS, OFF_MENU_CHANCE, OFF_MENU_CRAFT_PENALTY,
  MARKET_RESEARCH_COST, MARKET_RESEARCH_HOURS, RIVAL_SIPHON, RIVAL_CONTEST_MARKUP,
  LOAN_CYCLE_HOURS, LOAN_MIN_RATING, LOAN_MIN_REVENUE,
  FRANCHISE_FEE, FRANCHISE_ROYALTY, FRANCHISE_EFFICIENCY, FRANCHISE_MIN_LEVEL, TRAINING_PACKAGE_COST,
  EQUITY_VALUATION_MULT, EQUITY_MIN_VALUATION,
  SHOP_NAMES, gameHoursToMs, xpToNextLevel, staffCost, upgradeCost, restockCost, nodeShopCost,
} from './data';

const SAVE_KEY = 'boba-tycoon-save-v2';

// ---------- construction ----------

function makeIngredients(now: number): Record<string, IngredientState> {
  const out: Record<string, IngredientState> = {};
  for (const d of INGREDIENT_DEFS) {
    out[d.id] = {
      lots: [{ qty: d.startStock, expiresAt: now + gameHoursToMs(d.shelfLifeHours) }],
      pending: [],
      restocks: 0,
      consumedRecent: 0,
    };
  }
  return out;
}

function defaultMenu(level: number): BaseId[] {
  return BASES.filter((b) => b.unlockLevel <= level && !b.exclusiveCity).slice(0, BASE_MENU_SLOTS).map((b) => b.id);
}

function makeShop(id: number, nodeId: NodeId, indexInNode: number, level: number, lease: LeaseTerm, flagship: boolean): Shop {
  return {
    id,
    nodeId,
    name: SHOP_NAMES[nodeId][indexInNode] ?? `Shop ${indexInNode + 1}`,
    ingredients: makeIngredients(Date.now()),
    staff: { barista: 0, shaker: 0, topper: 0, cashier: 0, cleaner: 0 },
    upgrades: { brew_tier: 0, shaker_tier: 0, counter: 0, storage: 0, register: 0, decor: 0, menu_board: 0 },
    equipmentTiers: [],
    dirtyStations: [],
    drinksSinceClean: 0,
    ratingSum: 4,
    ratingCount: 1,
    sourcing: 'fresh',
    menu: defaultMenu(level),
    menuChangeReadyAt: 0,
    pendingMenu: null,
    priceMultiplier: 1,
    lease,
    flagship,
    spoilageWasted: 0,
  };
}

function freshState(carry?: Partial<Pick<GameState, 'pearls' | 'bp' | 'xp' | 'level' | 'lifetimeCash' | 'prestigeCount' | 'franchisePerks'>>, headstart = 0): GameState {
  const perks = carry?.franchisePerks ?? {};
  return {
    cash: SEED_CASH + 500 * (perks['seed_capital'] ?? 0) + headstart,
    pearls: carry?.pearls ?? 0,
    bp: carry?.bp ?? 0,
    xp: carry?.xp ?? 0,
    level: carry?.level ?? 1,
    lifetimeCash: carry?.lifetimeCash ?? 0,
    prestigeCount: carry?.prestigeCount ?? 0,
    shops: [makeShop(1, 'mission', 0, carry?.level ?? 1, 'mtm', false)],
    activeShopId: 1,
    unlockedNodes: ['mission'],
    franchisedNodes: {},
    franchisePerks: perks,
    customers: [],
    craft: null,
    walkAways: 0,
    drinksServed: 0,
    lastSeen: Date.now(),
    lastRentAt: Date.now(),
    nextCustomerId: 1,
    nextShopId: 2,
    nextLoanId: 1,
    spawnTimer: 5,
    burstQueue: 0,
    offlineEarnings: null,
    log: ['Welcome to Boba Tycoon! Serve customers before their patience runs out.'],
    rival: { interest: { soma: 0, chinatown: 0, sunset: 0, la: 0, nyc: 0 }, owned: [], researchCooldownUntil: {} },
    loans: [],
    revenueRecent: 0,
    gameStartedAt: Date.now(),
    equity: { founderPct: 100, rounds: 0, ousted: false, cashedOut: 0 },
    cateringSpawnedThisSession: false,
  };
}

// ---------- helpers ----------

export function nodeOf(shop: Shop) {
  return NODES.find((n) => n.id === shop.nodeId)!;
}

export function shopRating(shop: Shop): number {
  return shop.ratingSum / Math.max(1, shop.ratingCount);
}

export function ownedCities(state: GameState): Set<string> {
  return new Set(state.shops.map((sh) => nodeOf(sh).cityId));
}

export function unlockedBases(state: GameState): BaseId[] {
  const cities = ownedCities(state);
  return BASES.filter((b) => {
    if (b.unlockLevel > state.level) return false;
    if (b.exclusiveCity) {
      if (!cities.has(b.exclusiveCity)) return false;
      if (b.id === 'uji_matcha' && !state.shops.some((s) => s.equipmentTiers.includes(2))) return false;
    }
    return true;
  }).map((b) => b.id);
}

export function unlockedToppings(state: GameState): ToppingId[] {
  const cities = ownedCities(state);
  return TOPPINGS.filter((t) => {
    if (t.unlockLevel > state.level) return false;
    if (t.exclusiveCity && !cities.has(t.exclusiveCity)) return false;
    if (t.exclusiveNode && !state.unlockedNodes.includes(t.exclusiveNode)) return false;
    if (t.id === 'glitter_boba' && !state.shops.some((s) => s.equipmentTiers.includes(3))) return false;
    return true;
  }).map((t) => t.id);
}

export function menuSlots(shop: Shop): number {
  return BASE_MENU_SLOTS + shop.upgrades.menu_board;
}

export function menuFitScore(shop: Shop, state: GameState): number {
  const node = nodeOf(shop);
  const all = unlockedBases(state);
  const totalBias = all.reduce((s, b) => s + (node.tasteBias[b] ?? 1), 0);
  const featuredBias = shop.menu.filter((b) => all.includes(b)).reduce((s, b) => s + (node.tasteBias[b] ?? 1), 0);
  return totalBias > 0 ? featuredBias / totalBias : 1;
}

export function stockOf(shop: Shop, id: string): number {
  return shop.ingredients[id]?.lots.reduce((s, l) => s + l.qty, 0) ?? 0;
}

function ingredientsForOrder(order: DrinkOrder): Record<string, number> {
  const need: Record<string, number> = { tea: 1, milk: 1, sugar: order.sweetness > 0 ? 1 : 0, ice: order.ice !== 'none' ? 1 : 0 };
  if (order.base === 'fruit_tea' || order.base === 'strawberry_basil') need['fruit_puree'] = 1;
  for (const t of order.toppings) need[t] = (need[t] ?? 0) + 1;
  return need;
}

export function hasIngredientsFor(shop: Shop, order: DrinkOrder): boolean {
  const need = ingredientsForOrder(order);
  return Object.entries(need).every(([id, n]) => n === 0 || stockOf(shop, id) >= n);
}

function consumeIngredients(shop: Shop, order: DrinkOrder) {
  const need = ingredientsForOrder(order);
  for (const [id, n] of Object.entries(need)) {
    if (n <= 0) continue;
    const ing = shop.ingredients[id];
    if (!ing) continue;
    let remaining = n;
    ing.lots.sort((a, b) => a.expiresAt - b.expiresAt);
    for (const lot of ing.lots) {
      const take = Math.min(lot.qty, remaining);
      lot.qty -= take;
      remaining -= take;
      if (remaining <= 0) break;
    }
    ing.lots = ing.lots.filter((l) => l.qty > 0);
    ing.consumedRecent += n;
  }
}

export function sourcingDef(shop: Shop) {
  return SOURCING_TIERS.find((t) => t.id === shop.sourcing)!;
}

export function basePrice(order: DrinkOrder, shop: Shop, state: GameState): number {
  const base = BASES.find((b) => b.id === order.base)!;
  let price = base.price;
  for (const t of order.toppings) price += TOPPINGS.find((d) => d.id === t)!.priceAdd;
  price *= nodeOf(shop).priceCeilingMultiplier;
  price *= shop.priceMultiplier;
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
  return 3 + shop.upgrades.counter;
}

export function patienceWindow(shop: Shop, state: GameState): number {
  const node = nodeOf(shop);
  let w = Math.max(25, node.patienceWindowSeconds - Math.max(0, state.level - 1) * 0.3);
  if ((state.franchisePerks['airport_kiosk'] ?? 0) > 0) w *= 0.8;
  return w;
}

export function rivalSiphonFor(state: GameState, nodeId: NodeId): number {
  return state.rival.owned.includes(nodeId) ? RIVAL_SIPHON : 0;
}

export function spawnInterval(shop: Shop, state: GameState): number {
  const node = nodeOf(shop);
  const rating = shopRating(shop);
  let interval = (BASE_SPAWN_INTERVAL / (1 + 0.1 * state.level)) * node.spawnIntervalMultiplier;
  interval *= 1 - 0.06 * (rating - 3);
  if ((state.franchisePerks['mall_kiosk'] ?? 0) > 0) interval /= 1.15;
  const fit = menuFitScore(shop, state);
  interval /= 1 + 0.2 * fit; // up to +20% spawn at perfect fit
  // dynamic pricing elasticity
  const demandMult = Math.max(0.2, 1 - node.elasticity * (shop.priceMultiplier - 1));
  interval /= demandMult;
  if (shop.flagship) interval /= 1.1;
  const siphon = rivalSiphonFor(state, shop.nodeId);
  if (siphon > 0) interval /= 1 - siphon;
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
  const node = nodeOf(shop);
  const all = unlockedBases(state);
  const featured = shop.menu.filter((b) => all.includes(b));
  const offMenu = featured.length > 0 && featured.length < all.length && Math.random() < OFF_MENU_CHANCE + 0.01 * Math.max(0, shopRating(shop) - 3);
  const pool = offMenu ? all.filter((b) => !featured.includes(b)) : (featured.length > 0 ? featured : all);
  const base = pickWeighted(pool, (b) => node.tasteBias[b] ?? 1);
  const sweetness = SWEETNESS_LEVELS[Math.floor(Math.random() * SWEETNESS_LEVELS.length)];
  const ice = ICE_LEVELS[Math.floor(Math.random() * ICE_LEVELS.length)];
  let maxToppings = 0;
  if (state.level >= 16) maxToppings = 1 + Math.floor(Math.random() * 3);
  else if (state.level >= 6) maxToppings = Math.floor(Math.random() * 2);
  const available = unlockedToppings(state).filter((t) => {
    const def = TOPPINGS.find((d) => d.id === t)!;
    if (def.exclusiveNode && def.exclusiveNode !== shop.nodeId) return false;
    if (def.exclusiveCity && def.exclusiveCity !== node.cityId) return false;
    return true;
  });
  const toppings: ToppingId[] = [];
  const tpool = [...available];
  while (toppings.length < maxToppings && tpool.length > 0) {
    const idx = Math.floor(Math.random() * tpool.length);
    toppings.push(tpool.splice(idx, 1)[0]);
  }
  const picky = state.level >= 16 && Math.random() < 0.15;
  return { base, sweetness, ice, toppings, picky, offMenu };
}

function makeCustomer(state: GameState, shop: Shop): Customer {
  const node = nodeOf(shop);
  const order = generateOrder(state, shop);
  const window = patienceWindow(shop, state);
  const vip = Math.random() < 0.01;
  const photogenic = node.cityId === 'la' && Math.random() < 0.25;
  // catering / family multi-cup orders
  let catering = 0;
  if (node.catering && !state.cateringSpawnedThisSession && Math.random() < 0.03) {
    catering = node.id === 'sunset' ? 2 + Math.floor(Math.random() * 3) : 8 + Math.floor(Math.random() * 13);
    state.cateringSpawnedThisSession = true;
  }
  const patience = catering > 0 ? (node.id === 'sunset' ? 120 : 300 + Math.random() * 300) : window;
  return {
    id: state.nextCustomerId,
    name: CUSTOMER_NAMES[Math.floor(Math.random() * CUSTOMER_NAMES.length)],
    emoji: catering > 0 ? '🏢' : vip ? '🤩' : CUSTOMER_EMOJIS[Math.floor(Math.random() * CUSTOMER_EMOJIS.length)],
    order,
    patience,
    maxPatience: patience,
    vip,
    photogenic,
    catering,
    cateringDone: 0,
  };
}

export function idleRatePerSecond(shop: Shop, state: GameState): number {
  const hired = STAFF.filter((s) => shop.staff[s.role] > 0);
  if (hired.length === 0) return 0;
  const effBase = staffEfficiencyBase(state);
  const eff = hired.reduce((sum, s) => sum + Math.min(1, effBase + 0.05 * (shop.staff[s.role] - 1)), 0) / STAFF.length;
  const bases = unlockedBases(state).map((id) => BASES.find((b) => b.id === id)!);
  const avgValue = bases.reduce((s, b) => s + b.price, 0) / bases.length * nodeOf(shop).priceCeilingMultiplier * shop.priceMultiplier * 1.15;
  const avgIdlePrep = bases.reduce((s, b) => s + b.idlePrepTime, 0) / bases.length;
  const siphon = rivalSiphonFor(state, shop.nodeId);
  return (avgValue / avgIdlePrep) * eff * globalRevenueMultiplier(state) * (1 - siphon);
}

export function franchiseIncomePerSecond(state: GameState, nodeId: string): number {
  const fr = state.franchisedNodes[nodeId];
  if (!fr) return 0;
  const node = NODES.find((n) => n.id === nodeId)!;
  const bases = unlockedBases(state).map((id) => BASES.find((b) => b.id === id)!);
  const avgValue = bases.reduce((s, b) => s + b.price, 0) / bases.length * node.priceCeilingMultiplier;
  const avgIdlePrep = bases.reduce((s, b) => s + b.idlePrepTime, 0) / bases.length;
  return (avgValue / avgIdlePrep) * fr.efficiency * FRANCHISE_ROYALTY;
}

export function trailingValuation(state: GameState): number {
  return state.revenueRecent * EQUITY_VALUATION_MULT;
}

export function maxLoan(state: GameState): number {
  const active = state.shops.find((sh) => sh.id === state.activeShopId)!;
  return Math.floor(6 * state.revenueRecent * (shopRating(active) / 5));
}

export function loanEligible(state: GameState): boolean {
  const active = state.shops.find((sh) => sh.id === state.activeShopId)!;
  return state.revenueRecent >= LOAN_MIN_REVENUE && shopRating(active) >= LOAN_MIN_RATING;
}

function grantXpAndCash(state: GameState, cash: number, xp: number) {
  state.cash += cash;
  state.lifetimeCash += cash;
  state.revenueRecent += cash;
  state.xp += xp;
  while (state.xp >= xpToNextLevel(state.level)) {
    state.xp -= xpToNextLevel(state.level);
    state.level += 1;
    state.log.unshift(`⬆️ Level up! Now level ${state.level}.`);
  }
}

function computeSatisfaction(customer: Customer, craft: CraftState, shop: Shop, state: GameState): number {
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

  // craftFactor: mini-game precision constrained by sourcing tier, menu fit, off-menu penalty
  const src = sourcingDef(shop);
  let craftFactor = (craft.mixAccuracy + craft.shakeAccuracy) / 2;
  if (menuFitScore(shop, state) >= 0.8) craftFactor = Math.min(1, craftFactor + 0.1);
  if (customer.order.offMenu) craftFactor = Math.max(0, craftFactor - OFF_MENU_CRAFT_PENALTY);
  craftFactor = Math.min(src.craftCap, Math.max(src.craftFloor, craftFactor));
  if (shop.equipmentTiers.includes(2)) craftFactor = Math.min(1, craftFactor + 0.15);

  return Math.min(100, (speed + accuracy + craftFactor * 100) / 3);
}

function serveDrink(state: GameState, shop: Shop, customer: Customer, craft: CraftState): number {
  const node = nodeOf(shop);
  const satisfaction = computeSatisfaction(customer, craft, shop, state);
  const price = basePrice(customer.order, shop, state);
  let tip = price * (satisfaction / 100) * tipMultiplier(shop, state);
  if (customer.photogenic && craft.toppingsAdded.includes('glitter_boba')) tip *= 1.25;
  if (customer.order.picky && satisfaction >= 95) tip *= 1.5;
  if (node.heritageBonus && customer.order.toppings.length === 0 && (customer.order.base === 'black_milk_tea' || customer.order.base === 'thai_tea')) tip *= 1.10;
  if (node.loyalty) tip *= 1 + Math.min(0.2, state.drinksServed * 0.0005);
  let payout = (price + tip) * globalRevenueMultiplier(state);
  if (customer.vip) payout *= 5;

  shop.ratingSum += satisfaction / 20;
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
  return payout;
}

function finishNormalServe(state: GameState, shop: Shop, customer: Customer, craft: CraftState) {
  const payout = serveDrink(state, shop, customer, craft);
  grantXpAndCash(state, payout, 10 + 2 * craft.toppingsAdded.length);
  state.log.unshift(`${customer.emoji} ${customer.name} paid $${payout.toFixed(2)}${customer.vip ? ' — VIP 5x!' : ''}${customer.order.offMenu ? ' (off-menu)' : ''}`);
  state.log = state.log.slice(0, 8);
}

function dirtySlowdown(shop: Shop, station: StationId): number {
  return shop.dirtyStations.includes(station) ? 1.2 : 1;
}

export function brewTimeFor(base: BaseId, shop: Shop): number {
  const def = BASES.find((b) => b.id === base)!;
  let t = def.prepTime * Math.pow(0.9, shop.upgrades.brew_tier) * sourcingDef(shop).prepTimeMult;
  if (shop.equipmentTiers.includes(3) && (base === 'fruit_tea' || base === 'strawberry_basil')) t *= 0.8;
  return t * dirtySlowdown(shop, 'brew');
}

export function shakeWindow(shop: Shop): number {
  return 0.3 + 0.1 * shop.upgrades.shaker_tier;
}

export function forecastPerHour(shop: Shop, id: string): number {
  return shop.ingredients[id]?.consumedRecent ?? 0; // decayed hourly-ish counter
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
  restock: (ingredientId: string, bulk: boolean) => void;
  setSourcing: (tier: SourcingTier) => void;
  setPriceMultiplier: (mult: number) => void;
  requestMenuChange: (menu: BaseId[]) => void;
  hireStaff: (role: StaffRole) => void;
  buyUpgrade: (id: UpgradeId) => void;
  buyEquipment: (tier: number) => void;
  unlockNode: (nodeId: NodeId, lease: LeaseTerm) => void;
  buyShopInNode: (nodeId: NodeId) => void;
  flyTo: (shopId: number) => void;
  marketResearch: (nodeId: NodeId) => void;
  takeLoan: (amount: number, termIdx: number) => void;
  payoffLoan: (loanId: number) => void;
  franchiseNode: (nodeId: NodeId) => void;
  trainFranchise: (nodeId: NodeId) => void;
  buyoutFranchise: (nodeId: NodeId) => void;
  raiseRound: (pct: number) => void;
  acceptOuster: () => void;
  prestige: () => void;
  buyPerk: (id: string) => void;
  collectOffline: () => void;
  save: () => void;
  hardReset: () => void;
}

export type Store = GameState & Actions;

function reviveState(parsed: GameState): GameState {
  const fresh = freshState();
  const state: GameState = { ...fresh, ...parsed, craft: null, customers: [], offlineEarnings: null };
  const offlineSeconds = Math.min(Math.max(0, (Date.now() - (parsed.lastSeen ?? Date.now())) / 1000), OFFLINE_CAP_SECONDS);
  if (offlineSeconds > 60) {
    let revenue = 0;
    for (const shop of state.shops) revenue += idleRatePerSecond(shop, state) * offlineSeconds;
    for (const nodeId of Object.keys(state.franchisedNodes)) revenue += franchiseIncomePerSecond(state, nodeId) * offlineSeconds;
    if (revenue > 0) state.offlineEarnings = revenue;
  }
  state.lastSeen = Date.now();
  state.lastRentAt = Date.now();
  state.cateringSpawnedThisSession = false;
  return state;
}

function loadSaved(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return reviveState(JSON.parse(raw) as GameState);
  } catch {
    return null;
  }
}

export const useGame = create<Store>((set, get) => {
  const initial = loadSaved() ?? freshState();

  function update(fn: (s: GameState) => void) {
    const s = cloneState(get());
    fn(s);
    set(s);
  }

  function cloneState(s: Store): GameState {
    return JSON.parse(JSON.stringify({
      cash: s.cash, pearls: s.pearls, bp: s.bp, xp: s.xp, level: s.level,
      lifetimeCash: s.lifetimeCash, prestigeCount: s.prestigeCount,
      shops: s.shops, activeShopId: s.activeShopId, unlockedNodes: s.unlockedNodes,
      franchisedNodes: s.franchisedNodes, franchisePerks: s.franchisePerks,
      customers: s.customers, craft: s.craft,
      walkAways: s.walkAways, drinksServed: s.drinksServed,
      lastSeen: s.lastSeen, lastRentAt: s.lastRentAt,
      nextCustomerId: s.nextCustomerId, nextShopId: s.nextShopId, nextLoanId: s.nextLoanId,
      spawnTimer: s.spawnTimer, burstQueue: s.burstQueue,
      offlineEarnings: s.offlineEarnings, log: s.log,
      rival: s.rival, loans: s.loans, revenueRecent: s.revenueRecent,
      gameStartedAt: s.gameStartedAt, equity: s.equity,
      cateringSpawnedThisSession: s.cateringSpawnedThisSession,
    })) as GameState;
  }

  return {
    ...initial,

    tick: (dt) => update((s) => {
      const now = Date.now();
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const node = nodeOf(active);

      // ---- customer spawning (active shop) ----
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        if (s.customers.length < maxQueue(active)) {
          s.customers.push(makeCustomer(s, active));
          s.nextCustomerId += 1;
        } else {
          s.walkAways += 1;
        }
        const pattern = node.spawnPattern;
        if (pattern === 'burst' || pattern === 'lunch_burst') {
          if (s.burstQueue > 0) {
            s.burstQueue -= 1;
            s.spawnTimer = 1.5 + Math.random() * 2;
          } else if (Math.random() < (pattern === 'burst' ? 0.4 : 0.2)) {
            s.burstQueue = 2 + Math.floor(Math.random() * 3);
            s.spawnTimer = 1.5;
          } else {
            s.spawnTimer = spawnInterval(active, s) * 1.8;
          }
        } else {
          const mult = pattern === 'slow_steady' ? 1.2 : 1;
          s.spawnTimer = spawnInterval(active, s) * mult * (0.7 + Math.random() * 0.6);
        }
      }

      // ---- patience decay ----
      const expired: number[] = [];
      for (const c of s.customers) {
        c.patience -= dt;
        if (c.patience <= 0) expired.push(c.id);
      }
      if (expired.length > 0) {
        for (const id of expired) {
          const c = s.customers.find((x) => x.id === id)!;
          if (c.catering > 0 && c.cateringDone > 0) {
            // partial catering completion pays proportionally, no bonus
            const per = basePrice(c.order, active, s);
            const partial = per * c.cateringDone * globalRevenueMultiplier(s);
            grantXpAndCash(s, partial, 5 * c.cateringDone);
            s.log.unshift(`🏢 Catering only ${c.cateringDone}/${c.catering} done — partial pay $${partial.toFixed(0)}.`);
          } else {
            s.log.unshift(`😡 ${c.name} walked out!`);
          }
          active.ratingSum += 1;
          active.ratingCount += 1;
        }
        s.log = s.log.slice(0, 8);
        s.walkAways += expired.length;
        s.customers = s.customers.filter((c) => !expired.includes(c.id));
        if (s.craft && expired.includes(s.craft.customerId)) s.craft = null;
      }

      // ---- active craft: brew progress ----
      if (s.craft && s.craft.phase === 'brew') {
        s.craft.brewProgress += dt;
        if (s.craft.brewProgress >= s.craft.brewTime) s.craft.phase = 'mix';
      }

      // ---- staff automation in active shop ----
      const effBase = staffEfficiencyBase(s);
      if (!s.craft && s.customers.length > 0 && active.staff.barista > 0 && active.staff.shaker > 0 && active.staff.topper > 0 && active.staff.cashier > 0) {
        const c = s.customers[0];
        const base = BASES.find((b) => b.id === c.order.base)!;
        const eff = Math.min(1, effBase + 0.05 * (active.staff.barista - 1));
        const totalTime = (base.idlePrepTime * sourcingDef(active).prepTimeMult + c.order.toppings.length) / eff;
        const elapsed = c.maxPatience - c.patience;
        const perDrink = totalTime * (c.cateringDone + 1);
        if (elapsed >= perDrink && hasIngredientsFor(active, c.order)) {
          consumeIngredients(active, c.order);
          const autoCraft: CraftState = {
            customerId: c.id, phase: 'serve', brewProgress: 0, brewTime: 0,
            sweetnessSet: c.order.sweetness, iceSet: c.order.ice,
            mixAccuracy: 0.9, shakeAccuracy: 1,
            toppingsAdded: [...c.order.toppings], startedAt: 0,
          };
          if (c.catering > 0) {
            c.cateringDone += 1;
            if (c.cateringDone >= c.catering) {
              const per = basePrice(c.order, active, s);
              const lump = per * c.catering * 1.5 * globalRevenueMultiplier(s);
              grantXpAndCash(s, lump, 10 * c.catering);
              s.log.unshift(`🏢 Catering batch of ${c.catering} complete! Lump sum $${lump.toFixed(0)}.`);
              s.log = s.log.slice(0, 8);
              s.customers = s.customers.filter((x) => x.id !== c.id);
            }
          } else {
            finishNormalServe(s, active, c, autoCraft);
            s.customers = s.customers.filter((x) => x.id !== c.id);
          }
        }
      }

      // ---- idle income from non-active shops + franchise royalties ----
      for (const shop of s.shops) {
        if (shop.id === s.activeShopId) continue;
        const rate = idleRatePerSecond(shop, s);
        if (rate > 0) { s.cash += rate * dt; s.lifetimeCash += rate * dt; s.revenueRecent += rate * dt; }
      }
      for (const nodeId of Object.keys(s.franchisedNodes)) {
        const inc = franchiseIncomePerSecond(s, nodeId) * dt;
        s.cash += inc; s.lifetimeCash += inc;
        s.franchisedNodes[nodeId].trailingRevenue += inc;
      }

      // ---- ingredient arrivals & spoilage (all shops) ----
      for (const shop of s.shops) {
        for (const [id, ing] of Object.entries(shop.ingredients)) {
          const def = INGREDIENT_DEFS.find((d) => d.id === id)!;
          const arrived = ing.pending.filter((p) => p.arrivesAt <= now);
          if (arrived.length > 0) {
            for (const p of arrived) ing.lots.push({ qty: p.qty, expiresAt: now + gameHoursToMs(def.shelfLifeHours) });
            ing.pending = ing.pending.filter((p) => p.arrivesAt > now);
            if (shop.id === s.activeShopId) {
              s.log.unshift(`📦 ${def.name} delivery arrived at ${shop.name}.`);
              s.log = s.log.slice(0, 8);
            }
          }
          const spoiled = ing.lots.filter((l) => l.expiresAt <= now);
          if (spoiled.length > 0) {
            const qty = spoiled.reduce((sum, l) => sum + l.qty, 0);
            const waste = qty * def.baseRestockCost / def.restockAmount;
            shop.spoilageWasted += waste;
            ing.lots = ing.lots.filter((l) => l.expiresAt > now);
            if (shop.id === s.activeShopId && qty > 0) {
              s.log.unshift(`🗑️ ${qty} ${def.name} spoiled (~$${waste.toFixed(0)} wasted).`);
              s.log = s.log.slice(0, 8);
            }
          }
          ing.consumedRecent *= Math.pow(0.5, dt / 300); // ~5-min half-life trailing consumption
        }
        // pending menu application
        if (shop.pendingMenu && now >= shop.menuChangeReadyAt) {
          shop.menu = shop.pendingMenu;
          shop.pendingMenu = null;
        }
      }

      // ---- rent ----
      let rentPerHour = 0;
      for (const nid of s.unlockedNodes) {
        if (s.franchisedNodes[nid]) continue; // franchisee pays their own rent
        const n = NODES.find((x) => x.id === nid)!;
        const firstShop = s.shops.find((sh) => sh.nodeId === nid);
        const leaseMult = firstShop ? LEASES.find((l) => l.id === firstShop.lease)!.rentMult : 1;
        rentPerHour += n.rentPerHour * leaseMult;
      }
      const rentDue = (rentPerHour / 3600) * dt;
      if (s.cash >= rentDue) {
        s.cash -= rentDue;
      } else if (now - s.lastRentAt > 3600_000) {
        for (const shop of s.shops) shop.ratingSum = Math.max(shop.ratingCount * 0.5, shop.ratingSum - 0.5 * shop.ratingCount);
        s.lastRentAt = now;
        s.log.unshift('🏚️ Rent unpaid — shop ratings dropped!');
      }

      // ---- loans: payment cycles ----
      for (const loan of s.loans) {
        if (now >= loan.nextPaymentAt) {
          loan.nextPaymentAt = now + gameHoursToMs(LOAN_CYCLE_HOURS);
          if (s.cash >= loan.paymentPerCycle) {
            s.cash -= loan.paymentPerCycle;
            loan.remaining = Math.max(0, loan.remaining - loan.paymentPerCycle);
            loan.missedConsecutive = 0;
          } else {
            loan.missedConsecutive += 1;
            if (loan.missedConsecutive === 1) {
              active.ratingSum = Math.max(active.ratingCount * 0.5, active.ratingSum - 0.3 * active.ratingCount);
              loan.apr += 0.02;
              loan.paymentPerCycle *= 1 + 0.02 / (loan.termMonths / 12);
              s.log.unshift('🏦 Missed loan payment! Rating -0.3★, rate stepped up 2pp.');
            } else {
              const candidates = s.shops.flatMap((sh) => (Object.keys(sh.upgrades) as UpgradeId[]).filter((u) => sh.upgrades[u] > 0).map((u) => ({ sh, u })));
              if (candidates.length > 0) {
                const pick = candidates[Math.floor(Math.random() * candidates.length)];
                pick.sh.upgrades[pick.u] -= 1;
                s.log.unshift(`🏦 Bank seized equipment: ${pick.sh.name}'s ${pick.u} downgraded a tier!`);
              }
              loan.missedConsecutive = 0;
            }
            s.log = s.log.slice(0, 8);
          }
        }
      }
      s.loans = s.loans.filter((l) => l.remaining > 0.5);

      // ---- rival chain ----
      for (const nid of Object.keys(s.rival.interest)) {
        if (s.unlockedNodes.includes(nid as NodeId) || s.rival.owned.includes(nid)) continue;
        if ((s.rival.researchCooldownUntil[nid] ?? 0) > now) continue;
        const n = NODES.find((x) => x.id === nid)!;
        let rate = n.baseProfitability * (dt / 60) * 2.5; // ~2.5 interest pts per game-hour per profitability point
        const adjOwned = NODE_ADJACENCY[nid as NodeId].some((adj) => s.unlockedNodes.includes(adj));
        if (adjOwned) rate *= 0.8;
        s.rival.interest[nid] = (s.rival.interest[nid] ?? 0) + rate;
        if (s.rival.interest[nid] >= 100) {
          s.rival.owned.push(nid);
          s.log.unshift(`🏴 Rival chain "Pearl Palace" opened in ${n.name}! Customer pool there is siphoned 40%; contesting costs +50%.`);
          s.log = s.log.slice(0, 8);
        }
      }
      // clawback: owned-but-contested nodes slowly recover if rating high
      for (const shop of s.shops) {
        if (s.rival.owned.includes(shop.nodeId) && shopRating(shop) >= 4.0 && Math.random() < dt / 600) {
          s.rival.owned = s.rival.owned.filter((x) => x !== shop.nodeId);
          s.log.unshift(`🎉 Your rating won back ${nodeOf(shop).name} from Pearl Palace!`);
          s.log = s.log.slice(0, 8);
        }
      }

      // ---- equity: board ouster risk ----
      if (!s.equity.ousted && s.equity.founderPct < 50 && Math.random() < dt / 1800) {
        const growthOk = s.revenueRecent > 5000;
        if (!growthOk && Math.random() < 0.5) {
          s.equity.ousted = true;
          s.equity.cashedOut = trailingValuation(s) * (s.equity.founderPct / 100);
          s.log.unshift('🪑 The board voted to oust you!');
        }
      }

      // ---- trailing revenue decay (~10-min half-life) ----
      s.revenueRecent *= Math.pow(0.5, dt / 600);

      s.lastSeen = now;
    }),

    startCraft: (customerId) => update((s) => {
      if (s.craft) return;
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const c = s.customers.find((x) => x.id === customerId);
      if (!c) return;
      if (!hasIngredientsFor(active, c.order)) {
        s.log.unshift('❌ Out of ingredients for that order — order a restock (deliveries take time!).');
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
        const c = s.customers.find((x) => x.id === s.craft!.customerId);
        s.craft.phase = c && c.order.toppings.length > 0 ? 'topping' : 'serve';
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
        if (c.catering > 0) {
          c.cateringDone += 1;
          if (c.cateringDone >= c.catering) {
            const per = basePrice(c.order, active, s);
            const lump = per * c.catering * 1.5 * globalRevenueMultiplier(s);
            grantXpAndCash(s, lump, 10 * c.catering);
            s.log.unshift(`🏢 Catering batch of ${c.catering} complete! Lump sum $${lump.toFixed(0)}.`);
            s.log = s.log.slice(0, 8);
            s.customers = s.customers.filter((x) => x.id !== c.id);
          } else {
            s.log.unshift(`🏢 Catering progress: ${c.cateringDone}/${c.catering} drinks done.`);
            s.log = s.log.slice(0, 8);
          }
        } else {
          finishNormalServe(s, active, c, s.craft);
          s.customers = s.customers.filter((x) => x.id !== c.id);
        }
      }
      s.craft = null;
    }),

    cancelCraft: () => update((s) => { s.craft = null; }),

    cleanStation: (st) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      active.dirtyStations = active.dirtyStations.filter((x) => x !== st);
    }),

    restock: (ingredientId, bulk) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const def = INGREDIENT_DEFS.find((d) => d.id === ingredientId)!;
      const ing = active.ingredients[ingredientId];
      const src = sourcingDef(active);
      let cost = restockCost(def.baseRestockCost, ing.restocks, active.upgrades.storage, src.costMult);
      if (bulk) cost = Math.floor(cost * (1 - def.bulkDiscount));
      if (s.cash < cost) return;
      s.cash -= cost;
      ing.restocks += 1;
      const lead = bulk ? def.bulkLeadTimeHours : def.leadTimeHours;
      ing.pending.push({ qty: def.restockAmount, arrivesAt: Date.now() + gameHoursToMs(lead), cost });
    }),

    setSourcing: (tier) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      const def = SOURCING_TIERS.find((t) => t.id === tier)!;
      if (s.level < def.unlockLevel) return;
      active.sourcing = tier;
      s.log.unshift(`${def.emoji} ${active.name} switched to ${def.name} sourcing.`);
      s.log = s.log.slice(0, 8);
    }),

    setPriceMultiplier: (mult) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      active.priceMultiplier = Math.min(1.5, Math.max(0.8, mult));
    }),

    requestMenuChange: (menu) => update((s) => {
      const active = s.shops.find((sh) => sh.id === s.activeShopId)!;
      if (menu.length === 0 || menu.length > menuSlots(active)) return;
      if (s.cash < MENU_CHANGE_COST) return;
      if (active.pendingMenu) return;
      s.cash -= MENU_CHANGE_COST;
      active.pendingMenu = menu;
      active.menuChangeReadyAt = Date.now() + gameHoursToMs(MENU_CHANGE_COOLDOWN_HOURS);
      s.log.unshift(`📋 New menu printing for ${active.name} — takes effect in ${MENU_CHANGE_COOLDOWN_HOURS} game hours.`);
      s.log = s.log.slice(0, 8);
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
      const cities = ownedCities(s);
      if (def.requiresCity && !cities.has(def.requiresCity)) return;
      if (def.requiresAllCities && !(cities.has('sf') && cities.has('la') && cities.has('nyc'))) return;
      if (def.requiredShopLevel && s.level < def.requiredShopLevel) return;
      if (s.cash < def.cost) return;
      s.cash -= def.cost;
      active.equipmentTiers.push(tier);
      s.log.unshift(`${def.emoji} Installed ${def.name}!`);
      s.log = s.log.slice(0, 8);
    }),

    unlockNode: (nodeId, lease) => update((s) => {
      const def = NODES.find((n) => n.id === nodeId)!;
      if (s.unlockedNodes.includes(nodeId)) return;
      if (s.level < def.requiredLevel) return;
      if (def.requiresNode && !s.unlockedNodes.includes(def.requiresNode)) return;
      if (def.requiresAllSF && !(['mission', 'soma', 'chinatown', 'sunset'] as NodeId[]).every((n) => s.unlockedNodes.includes(n))) return;
      if (def.requiredRating) {
        const best = Math.max(...s.shops.map((sh) => shopRating(sh)));
        if (best < def.requiredRating) return;
      }
      let cost = def.unlockCost;
      if (s.rival.owned.includes(nodeId)) cost = Math.floor(cost * RIVAL_CONTEST_MARKUP);
      if (s.cash < cost) return;
      if (s.shops.length >= MAX_SHOPS_TOTAL) return;
      s.cash -= cost;
      s.unlockedNodes.push(nodeId);
      const flagship = lease === 'y30';
      s.shops.push(makeShop(s.nextShopId, nodeId, 0, s.level, lease, flagship));
      s.nextShopId += 1;
      s.log.unshift(`${def.emoji} Opened your first shop in ${def.name}${flagship ? ' — Flagship Corner Lot!' : ''}${s.rival.owned.includes(nodeId) ? ' (contesting Pearl Palace)' : ''}`);
      s.log = s.log.slice(0, 8);
    }),

    buyShopInNode: (nodeId) => update((s) => {
      if (!s.unlockedNodes.includes(nodeId)) return;
      if (s.franchisedNodes[nodeId]) return;
      const inNode = s.shops.filter((sh) => sh.nodeId === nodeId).length;
      if (inNode >= MAX_SHOPS_PER_NODE || s.shops.length >= MAX_SHOPS_TOTAL) return;
      const cost = nodeShopCost(inNode);
      if (s.cash < cost) return;
      s.cash -= cost;
      const first = s.shops.find((sh) => sh.nodeId === nodeId);
      s.shops.push(makeShop(s.nextShopId, nodeId, inNode, s.level, first?.lease ?? 'mtm', false));
      s.nextShopId += 1;
    }),

    flyTo: (shopId) => update((s) => {
      const shop = s.shops.find((sh) => sh.id === shopId);
      if (!shop || s.franchisedNodes[shop.nodeId]) return;
      s.activeShopId = shopId;
      s.customers = [];
      s.craft = null;
      s.spawnTimer = 3;
      s.burstQueue = 0;
    }),

    marketResearch: (nodeId) => update((s) => {
      if (s.unlockedNodes.includes(nodeId) || s.rival.owned.includes(nodeId)) return;
      if (s.cash < MARKET_RESEARCH_COST) return;
      s.cash -= MARKET_RESEARCH_COST;
      s.rival.researchCooldownUntil[nodeId] = Date.now() + gameHoursToMs(MARKET_RESEARCH_HOURS);
      s.log.unshift(`🔎 Market research in ${NODES.find((n) => n.id === nodeId)!.name} — rival interest paused ${MARKET_RESEARCH_HOURS} game hours.`);
      s.log = s.log.slice(0, 8);
    }),

    takeLoan: (amount, termIdx) => update((s) => {
      if (!loanEligible(s)) return;
      const term = LOAN_TERMS[termIdx];
      if (!term) return;
      const cap = maxLoan(s);
      const principal = Math.min(amount, cap);
      if (principal <= 0) return;
      const totalOwed = principal * (1 + term.apr * (term.months / 12));
      const cycles = term.months; // one payment cycle per "month"
      const loan: Loan = {
        id: s.nextLoanId,
        principal,
        remaining: totalOwed,
        apr: term.apr,
        termMonths: term.months,
        paymentPerCycle: totalOwed / cycles,
        nextPaymentAt: Date.now() + gameHoursToMs(LOAN_CYCLE_HOURS),
        missedConsecutive: 0,
      };
      s.nextLoanId += 1;
      s.loans.push(loan);
      s.cash += principal;
      s.log.unshift(`🏦 Borrowed $${principal.toFixed(0)} (${term.name}).`);
      s.log = s.log.slice(0, 8);
    }),

    payoffLoan: (loanId) => update((s) => {
      const loan = s.loans.find((l) => l.id === loanId);
      if (!loan) return;
      const payoff = loan.remaining * 1.02; // 2% prepayment fee
      if (s.cash < payoff) return;
      s.cash -= payoff;
      s.loans = s.loans.filter((l) => l.id !== loanId);
      s.log.unshift(`🏦 Loan paid off early ($${payoff.toFixed(0)} incl. 2% fee).`);
      s.log = s.log.slice(0, 8);
    }),

    franchiseNode: (nodeId) => update((s) => {
      if (s.level < FRANCHISE_MIN_LEVEL) return;
      if (!s.unlockedNodes.includes(nodeId) || s.franchisedNodes[nodeId]) return;
      const shopsInNode = s.shops.filter((sh) => sh.nodeId === nodeId);
      if (shopsInNode.some((sh) => sh.id === s.activeShopId)) {
        const other = s.shops.find((sh) => sh.nodeId !== nodeId && !s.franchisedNodes[sh.nodeId]);
        if (!other) return; // can't franchise your only playable node
        s.activeShopId = other.id;
        s.customers = [];
        s.craft = null;
      }
      s.franchisedNodes[nodeId] = { efficiency: FRANCHISE_EFFICIENCY, trailingRevenue: 0 };
      s.cash += FRANCHISE_FEE;
      s.lifetimeCash += FRANCHISE_FEE;
      s.log.unshift(`🤝 Franchised ${NODES.find((n) => n.id === nodeId)!.name}: $${FRANCHISE_FEE.toLocaleString()} fee + 8% royalties. No more manual play there.`);
      s.log = s.log.slice(0, 8);
    }),

    trainFranchise: (nodeId) => update((s) => {
      const fr = s.franchisedNodes[nodeId];
      if (!fr || s.cash < TRAINING_PACKAGE_COST) return;
      s.cash -= TRAINING_PACKAGE_COST;
      const gain = 0.10 * Math.pow(0.6, Math.round((fr.efficiency - FRANCHISE_EFFICIENCY) / 0.06)); // diminishing
      fr.efficiency = Math.min(0.95, fr.efficiency + gain);
      s.log.unshift(`🎓 Training package sent — franchisee efficiency now ${(fr.efficiency * 100).toFixed(0)}%.`);
      s.log = s.log.slice(0, 8);
    }),

    buyoutFranchise: (nodeId) => update((s) => {
      const fr = s.franchisedNodes[nodeId];
      if (!fr) return;
      const cost = Math.max(FRANCHISE_FEE, fr.trailingRevenue * 20);
      if (s.cash < cost) return;
      s.cash -= cost;
      delete s.franchisedNodes[nodeId];
      s.log.unshift(`🤝 Bought out the ${NODES.find((n) => n.id === nodeId)!.name} franchisee for $${cost.toFixed(0)} — it's yours again.`);
      s.log = s.log.slice(0, 8);
    }),

    raiseRound: (pct) => update((s) => {
      if (s.equity.ousted) return;
      const valuation = trailingValuation(s);
      if (valuation < EQUITY_MIN_VALUATION) return;
      const sell = Math.min(pct, s.equity.founderPct);
      if (sell <= 0) return;
      const proceeds = valuation * (sell / 100);
      s.equity.founderPct -= sell;
      s.equity.rounds += 1;
      s.cash += proceeds;
      s.lifetimeCash += proceeds;
      s.log.unshift(`💼 Raised $${proceeds.toFixed(0)} selling ${sell}% equity (round ${s.equity.rounds}). Founder ownership: ${s.equity.founderPct.toFixed(0)}%${s.equity.founderPct < 50 ? ' — ⚠️ board has control!' : ''}`);
      s.log = s.log.slice(0, 8);
    }),

    acceptOuster: () => update((s) => {
      // New Game+ with cash headstart from the payout
      const headstart = Math.floor(s.equity.cashedOut);
      const carried = {
        pearls: s.pearls, bp: s.bp, xp: s.xp, level: s.level,
        lifetimeCash: s.lifetimeCash, prestigeCount: s.prestigeCount,
        franchisePerks: s.franchisePerks,
      };
      const fresh = freshState(carried, headstart);
      fresh.log.unshift(`🪑 Cashed out for $${headstart.toLocaleString()}. New venture, new hustle.`);
      Object.assign(s, fresh);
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
