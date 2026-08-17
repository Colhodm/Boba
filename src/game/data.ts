import type { BaseId, ToppingId, CityId, StaffRole, UpgradeId, IceLevel, SweetnessLevel } from './types';

export interface BaseDef {
  id: BaseId;
  name: string;
  emoji: string;
  unlockLevel: number;
  prepTime: number; // manual seconds
  idlePrepTime: number;
  price: number;
  exclusiveCity?: CityId; // requires equipment/city unlock
}

export const BASES: BaseDef[] = [
  { id: 'black_milk_tea', name: 'Black Milk Tea', emoji: '🧋', unlockLevel: 1, prepTime: 8, idlePrepTime: 3, price: 4.5 },
  { id: 'thai_tea', name: 'Thai Tea', emoji: '🟠', unlockLevel: 3, prepTime: 10, idlePrepTime: 4, price: 5.0 },
  { id: 'taro', name: 'Taro', emoji: '🟣', unlockLevel: 5, prepTime: 12, idlePrepTime: 4.5, price: 5.5 },
  { id: 'matcha', name: 'Matcha', emoji: '🍵', unlockLevel: 8, prepTime: 10, idlePrepTime: 4, price: 5.5 },
  { id: 'brown_sugar', name: 'Brown Sugar', emoji: '🟤', unlockLevel: 12, prepTime: 15, idlePrepTime: 5, price: 6.5 },
  { id: 'fruit_tea', name: 'Fruit Tea', emoji: '🥭', unlockLevel: 15, prepTime: 9, idlePrepTime: 3.5, price: 6.0 },
  { id: 'cheese_foam_series', name: 'Cheese Foam Series', emoji: '🧀', unlockLevel: 20, prepTime: 14, idlePrepTime: 5, price: 7.5 },
  { id: 'uji_matcha', name: 'Uji Matcha', emoji: '🌿', unlockLevel: 10, prepTime: 11, idlePrepTime: 4, price: 7.0, exclusiveCity: 'sf' },
  { id: 'strawberry_basil', name: 'Strawberry Basil', emoji: '🍓', unlockLevel: 12, prepTime: 10, idlePrepTime: 4, price: 7.0, exclusiveCity: 'la' },
  { id: 'cold_brew_boba', name: 'Bodega Cold Brew', emoji: '☕', unlockLevel: 25, prepTime: 9, idlePrepTime: 3.5, price: 8.0, exclusiveCity: 'nyc' },
];

export interface ToppingDef {
  id: ToppingId;
  name: string;
  emoji: string;
  unlockLevel: number;
  prepAdd: number;
  cost: number;
  priceAdd: number;
  exclusiveCity?: CityId;
}

export const TOPPINGS: ToppingDef[] = [
  { id: 'tapioca', name: 'Tapioca Pearls', emoji: '⚫', unlockLevel: 1, prepAdd: 2, cost: 0.10, priceAdd: 0.50 },
  { id: 'popping', name: 'Popping Boba', emoji: '🫧', unlockLevel: 6, prepAdd: 2, cost: 0.15, priceAdd: 0.60 },
  { id: 'grass_jelly', name: 'Grass Jelly', emoji: '🟩', unlockLevel: 9, prepAdd: 2, cost: 0.12, priceAdd: 0.55 },
  { id: 'pudding', name: 'Pudding', emoji: '🍮', unlockLevel: 11, prepAdd: 3, cost: 0.18, priceAdd: 0.70 },
  { id: 'aloe', name: 'Aloe Vera', emoji: '🌵', unlockLevel: 14, prepAdd: 2, cost: 0.15, priceAdd: 0.55 },
  { id: 'cheese_foam', name: 'Cheese Foam Cap', emoji: '☁️', unlockLevel: 18, prepAdd: 4, cost: 0.25, priceAdd: 1.00 },
  { id: 'red_bean', name: 'Red Bean', emoji: '🫘', unlockLevel: 22, prepAdd: 2, cost: 0.14, priceAdd: 0.55 },
  { id: 'egg_pudding', name: 'Classic Egg Pudding', emoji: '🥚', unlockLevel: 20, prepAdd: 3, cost: 0.20, priceAdd: 0.80, exclusiveCity: 'nyc' },
  { id: 'glitter_boba', name: 'Glitter Boba', emoji: '✨', unlockLevel: 14, prepAdd: 2, cost: 0.20, priceAdd: 0.60, exclusiveCity: 'la' },
];

export const SWEETNESS_LEVELS: SweetnessLevel[] = [0, 25, 50, 75, 100, 125];
export const ICE_LEVELS: IceLevel[] = ['none', 'less', 'regular', 'extra'];
export const ICE_LABELS: Record<IceLevel, string> = { none: 'No Ice', less: 'Less Ice', regular: 'Regular Ice', extra: 'Extra Ice' };

export interface StaffDef {
  role: StaffRole;
  name: string;
  emoji: string;
  desc: string;
  baseCost: number;
  maxLevel: number;
}

export const STAFF: StaffDef[] = [
  { role: 'barista', name: 'Barista', emoji: '👩‍🍳', desc: 'Auto-runs Brew + Mix stations (70% speed, +5%/level)', baseCost: 500, maxLevel: 10 },
  { role: 'shaker', name: 'Shaker', emoji: '💪', desc: 'Auto-runs Shake station, always perfect (80% speed)', baseCost: 750, maxLevel: 10 },
  { role: 'topper', name: 'Topper', emoji: '🤹', desc: 'Auto-adds toppings (90% speed)', baseCost: 400, maxLevel: 10 },
  { role: 'cashier', name: 'Cashier', emoji: '💁', desc: 'Auto-serves finished drinks instantly', baseCost: 300, maxLevel: 10 },
  { role: 'cleaner', name: 'Cleaner', emoji: '🧹', desc: 'Prevents dirty-station slowdowns', baseCost: 600, maxLevel: 10 },
];

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  emoji: string;
  desc: string;
  baseCost: number;
  costGrowth: number;
  maxTier: number;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'brew_tier', name: 'Brew Station', emoji: '🫖', desc: '-10% brew time per tier', baseCost: 200, costGrowth: 1.4, maxTier: 5 },
  { id: 'shaker_tier', name: 'Shaker', emoji: '🥤', desc: '+0.1s perfect-shake window per tier', baseCost: 250, costGrowth: 1.4, maxTier: 5 },
  { id: 'counter', name: 'Counter Expansion', emoji: '🪑', desc: '+1 max queue slot per tier', baseCost: 1000, costGrowth: 1.6, maxTier: 8 },
  { id: 'storage', name: 'Storage Expansion', emoji: '📦', desc: '+50 stock cap, 5% bulk-restock discount per tier', baseCost: 300, costGrowth: 1.35, maxTier: 5 },
  { id: 'register', name: 'Register Upgrade', emoji: '🖥️', desc: '+1 concurrent checkout per tier', baseCost: 2000, costGrowth: 2, maxTier: 3 },
  { id: 'decor', name: 'Decor', emoji: '🪴', desc: '+2% tip multiplier per tier', baseCost: 800, costGrowth: 1.5, maxTier: 5 },
];

export interface CityDef {
  id: CityId;
  name: string;
  emoji: string;
  unlockCost: number;
  requiredLevel: number;
  requiresCity?: CityId;
  rentPerHour: number;
  spawnIntervalMultiplier: number;
  spawnPattern: 'smooth' | 'burst';
  patienceWindowSeconds: number;
  priceCeilingMultiplier: number;
  tasteBias: Partial<Record<BaseId, number>>;
  pin: { x: number; y: number };
  blurb: string;
}

export const CITIES: CityDef[] = [
  {
    id: 'sf', name: 'San Francisco', emoji: '🌉', unlockCost: 0, requiredLevel: 1, rentPerHour: 20,
    spawnIntervalMultiplier: 1.0, spawnPattern: 'smooth', patienceWindowSeconds: 45, priceCeilingMultiplier: 1.0,
    tasteBias: { brown_sugar: 1.4, uji_matcha: 1.5, matcha: 1.3 },
    pin: { x: 8, y: 42 },
    blurb: 'Health-conscious crowd. Loves Brown Sugar & Uji Matcha.',
  },
  {
    id: 'la', name: 'Los Angeles', emoji: '🌴', unlockCost: 75000, requiredLevel: 12, rentPerHour: 35,
    spawnIntervalMultiplier: 1 / 1.15, spawnPattern: 'smooth', patienceWindowSeconds: 40, priceCeilingMultiplier: 1.1,
    tasteBias: { fruit_tea: 1.5, strawberry_basil: 1.5 },
    pin: { x: 14, y: 60 },
    blurb: 'Busy & Instagram-driven. Photogenic orders tip +25%.',
  },
  {
    id: 'nyc', name: 'New York', emoji: '🗽', unlockCost: 400000, requiredLevel: 25, requiresCity: 'la', rentPerHour: 60,
    spawnIntervalMultiplier: 1 / 1.3, spawnPattern: 'burst', patienceWindowSeconds: 30, priceCeilingMultiplier: 1.25,
    tasteBias: { black_milk_tea: 1.3, thai_tea: 1.2, cold_brew_boba: 1.4 },
    pin: { x: 87, y: 38 },
    blurb: 'High volume, rush-hour bursts, very impatient.',
  },
];

export interface EquipmentTierDef {
  tier: number;
  name: string;
  emoji: string;
  requiresCity?: CityId;
  requiresAllCities?: boolean;
  requiredShopLevel?: number;
  cost: number;
  desc: string;
}

export const EQUIPMENT_TIERS: EquipmentTierDef[] = [
  { tier: 2, name: 'SF Artisan Ceramic Brewer', emoji: '🏺', requiresCity: 'sf', requiredShopLevel: 10, cost: 15000, desc: '+15% brew quality (raises satisfaction floor), unlocks Uji Matcha base' },
  { tier: 3, name: 'LA Cold-Press Fruit Infuser', emoji: '🍹', requiresCity: 'la', cost: 30000, desc: '+20% speed on Fruit Tea bases, unlocks Glitter Boba topping' },
  { tier: 4, name: 'NYC High-Throughput Rig', emoji: '⚙️', requiresCity: 'nyc', cost: 80000, desc: '+2 concurrent Register slots for burst crowds' },
  { tier: 5, name: 'Cross-City World Tour Rig', emoji: '🌍', requiresAllCities: true, cost: 250000, desc: '+10% global revenue across every owned shop' },
];

export interface PerkDef {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  cost: number;
  maxLevel: number; // 0 = infinite/repeatable
}

export const FRANCHISE_PERKS: PerkDef[] = [
  { id: 'global_revenue', name: 'Franchise Brand Power', emoji: '📈', desc: '+1% global revenue per level (repeatable)', cost: 1, maxLevel: 0 },
  { id: 'staff_floor', name: 'Staff Training Program', emoji: '🎓', desc: '+5% base staff efficiency per level', cost: 3, maxLevel: 4 },
  { id: 'night_market', name: 'Night Market Cart', emoji: '🏮', desc: 'Store archetype: +10% tips everywhere', cost: 5, maxLevel: 1 },
  { id: 'mall_kiosk', name: 'Mall Kiosk', emoji: '🛍️', desc: 'Store archetype: +15% customer spawn rate', cost: 8, maxLevel: 1 },
  { id: 'airport_kiosk', name: 'Airport Kiosk', emoji: '✈️', desc: 'Store archetype: +25% prices, -20% patience', cost: 12, maxLevel: 1 },
  { id: 'seed_capital', name: 'Seed Capital', emoji: '💰', desc: 'Start each prestige with +$500 per level', cost: 2, maxLevel: 10 },
];

export const INGREDIENT_DEFS: { id: string; name: string; emoji: string; startStock: number; baseRestockCost: number; restockAmount: number }[] = [
  { id: 'tea', name: 'Tea Base', emoji: '🍃', startStock: 50, baseRestockCost: 10, restockAmount: 50 },
  { id: 'milk', name: 'Milk', emoji: '🥛', startStock: 50, baseRestockCost: 8, restockAmount: 50 },
  { id: 'sugar', name: 'Sweetener', emoji: '🍬', startStock: 50, baseRestockCost: 5, restockAmount: 50 },
  { id: 'ice', name: 'Ice', emoji: '🧊', startStock: 50, baseRestockCost: 4, restockAmount: 50 },
  { id: 'tapioca', name: 'Tapioca Pearls', emoji: '⚫', startStock: 30, baseRestockCost: 12, restockAmount: 30 },
  { id: 'popping', name: 'Popping Boba', emoji: '🫧', startStock: 30, baseRestockCost: 14, restockAmount: 30 },
  { id: 'grass_jelly', name: 'Grass Jelly', emoji: '🟩', startStock: 30, baseRestockCost: 12, restockAmount: 30 },
  { id: 'pudding', name: 'Pudding', emoji: '🍮', startStock: 30, baseRestockCost: 15, restockAmount: 30 },
  { id: 'aloe', name: 'Aloe Vera', emoji: '🌵', startStock: 30, baseRestockCost: 13, restockAmount: 30 },
  { id: 'cheese_foam', name: 'Cheese Foam', emoji: '☁️', startStock: 30, baseRestockCost: 18, restockAmount: 30 },
  { id: 'red_bean', name: 'Red Bean', emoji: '🫘', startStock: 30, baseRestockCost: 13, restockAmount: 30 },
  { id: 'egg_pudding', name: 'Egg Pudding', emoji: '🥚', startStock: 30, baseRestockCost: 16, restockAmount: 30 },
  { id: 'glitter_boba', name: 'Glitter Boba', emoji: '✨', startStock: 30, baseRestockCost: 16, restockAmount: 30 },
];

export const CUSTOMER_NAMES = ['Mia', 'Leo', 'Ava', 'Kai', 'Zoe', 'Max', 'Lily', 'Ethan', 'Nora', 'Sam', 'Iris', 'Jude', 'Ruby', 'Finn', 'Cleo', 'Remy'];
export const CUSTOMER_EMOJIS = ['🧑', '👩', '👨', '🧕', '👩‍🦱', '👨‍🦰', '👵', '👴', '🧑‍🎤', '👩‍💼', '👨‍🎨', '🧑‍🔬'];

export const TIP_MULTIPLIER = 0.30;
export const MESS_THRESHOLD = 15;
export const BASE_SPAWN_INTERVAL = 12;
export const OFFLINE_CAP_SECONDS = 8 * 3600;
export const PRESTIGE_LEVEL_REQ = 40;
export const PRESTIGE_CASH_REQ = 10_000_000;
export const SEED_CASH = 100;
export const MAX_SHOPS_TOTAL = 8;
export const MAX_SHOPS_PER_CITY = 3;

export const SHOP_NAMES: Record<CityId, string[]> = {
  sf: ['Mission', 'Marina', 'SOMA'],
  la: ['Venice', 'Silver Lake', 'K-Town'],
  nyc: ['SoHo', 'Flushing', 'Midtown'],
};

export function xpToNextLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.5));
}

export function staffCost(def: StaffDef, currentLevel: number): number {
  return Math.floor(def.baseCost * Math.pow(1.15, currentLevel));
}

export function upgradeCost(def: UpgradeDef, currentTier: number): number {
  return Math.floor(def.baseCost * Math.pow(def.costGrowth, currentTier + 1));
}

export function restockCost(baseCost: number, restocks: number, storageTier: number): number {
  const discount = 1 - 0.05 * storageTier;
  return Math.max(1, Math.floor(baseCost * Math.pow(1.03, restocks) * discount));
}

export function cityShopCost(shopsInCity: number): number {
  return Math.floor(20000 * Math.pow(2.2, shopsInCity));
}
