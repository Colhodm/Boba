import type { BaseId, ToppingId, NodeId, CityId, StaffRole, UpgradeId, IceLevel, SweetnessLevel, SourcingTier, LeaseTerm } from './types';

// Time compression: the design doc speaks in real hours/days for spoilage, restock
// lead times, menu cooldowns, loan cycles and rival growth. For playability one
// "game hour" = 1 real minute (TIME_SCALE), so a 24h shelf life = 24 minutes.
export const TIME_SCALE = 60; // real seconds per game hour
export const gameHoursToMs = (h: number) => h * TIME_SCALE * 1000;

export interface BaseDef {
  id: BaseId;
  name: string;
  emoji: string;
  unlockLevel: number;
  prepTime: number;
  idlePrepTime: number;
  price: number;
  exclusiveCity?: CityId;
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
  exclusiveNode?: NodeId;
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
  { id: 'almond_jelly', name: 'Housemade Almond Jelly', emoji: '🥛', unlockLevel: 4, prepAdd: 2, cost: 0.16, priceAdd: 0.60, exclusiveNode: 'mission' },
];

export const SWEETNESS_LEVELS: SweetnessLevel[] = [0, 25, 50, 75, 100, 125];
export const ICE_LEVELS: IceLevel[] = ['none', 'less', 'regular', 'extra'];
export const ICE_LABELS: Record<IceLevel, string> = { none: 'No Ice', less: 'Less Ice', regular: 'Regular Ice', extra: 'Extra Ice' };

export interface SourcingDef {
  id: SourcingTier;
  name: string;
  emoji: string;
  desc: string;
  prepTimeMult: number;
  costMult: number;
  craftCap: number;   // max craftFactor (0..1)
  craftFloor: number; // min craftFactor
  unlockLevel: number;
}

export const SOURCING_TIERS: SourcingDef[] = [
  { id: 'powdered', name: 'Powdered / Instant', emoji: '🥡', desc: '-40% prep time, -50% ingredient cost, but craft quality is capped at 50% — silently poisons your Shop Rating.', prepTimeMult: 0.6, costMult: 0.5, craftCap: 0.5, craftFloor: 0, unlockLevel: 1 },
  { id: 'fresh', name: 'House-Made / Fresh-Brewed', emoji: '🫖', desc: 'The artisan default. Baseline prep, cost, and uncapped craft quality.', prepTimeMult: 1, costMult: 1, craftCap: 1, craftFloor: 0, unlockLevel: 1 },
  { id: 'single_origin', name: 'Single-Origin / Award-Grade', emoji: '🏅', desc: '+15% prep time, +30% cost, but craft quality floor of 20% — bad shakes still read "good enough".', prepTimeMult: 1.15, costMult: 1.3, craftCap: 1, craftFloor: 0.2, unlockLevel: 20 },
];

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
  { id: 'menu_board', name: 'Menu Board Expansion', emoji: '📋', desc: '+1 featured menu slot per tier (base 6, max 12)', baseCost: 600, costGrowth: 1.45, maxTier: 6 },
];

export interface NodeDef {
  id: NodeId;
  cityId: CityId;
  name: string;
  emoji: string;
  unlockCost: number;
  requiredLevel: number;
  requiredRating?: number; // Sunset is reputation-gated
  requiresNode?: NodeId;
  requiresAllSF?: boolean;
  rentPerHour: number;
  spawnIntervalMultiplier: number;
  spawnPattern: 'smooth' | 'burst' | 'lunch_burst' | 'slow_steady';
  patienceWindowSeconds: number;
  priceCeilingMultiplier: number;
  tasteBias: Partial<Record<BaseId, number>>;
  elasticity: number; // dynamic pricing demand elasticity
  pin: { x: number; y: number }; // on its map (US map for la/nyc + sf marker, SF sub-map for neighborhoods)
  blurb: string;
  catering: boolean; // can spawn catering orders
  heritageBonus?: boolean; // Chinatown: +10% tip for unmodified classics
  loyalty?: boolean; // Sunset: repeat-customer tip bonus
  wordOfMouth?: boolean; // Mission: craft-driven spawn creep
  baseProfitability: number; // drives rival interest growth
}

export const NODES: NodeDef[] = [
  {
    id: 'mission', cityId: 'sf', name: 'The Mission', emoji: '🌮', unlockCost: 0, requiredLevel: 1, rentPerHour: 15,
    spawnIntervalMultiplier: 1.0, spawnPattern: 'smooth', patienceWindowSeconds: 45, priceCeilingMultiplier: 1.0,
    tasteBias: { black_milk_tea: 1.2, uji_matcha: 1.3, matcha: 1.2 }, elasticity: 0.5,
    pin: { x: 38, y: 52 }, blurb: 'Tea-forward, craft-curious. Great craftsmanship builds word-of-mouth.',
    catering: false, wordOfMouth: true, baseProfitability: 1.0,
  },
  {
    id: 'soma', cityId: 'sf', name: 'SOMA / Yerba Buena', emoji: '🏢', unlockCost: 40000, requiredLevel: 8, rentPerHour: 30,
    spawnIntervalMultiplier: 0.9, spawnPattern: 'lunch_burst', patienceWindowSeconds: 35, priceCeilingMultiplier: 1.05,
    tasteBias: { matcha: 1.3, cheese_foam_series: 1.4 }, elasticity: 0.6,
    pin: { x: 58, y: 34 }, blurb: 'Office crowd, lunch-rush bursts, unlocks Bulk Catering orders.',
    catering: true, baseProfitability: 1.3,
  },
  {
    id: 'chinatown', cityId: 'sf', name: 'Chinatown', emoji: '🏮', unlockCost: 55000, requiredLevel: 10, rentPerHour: 25,
    spawnIntervalMultiplier: 0.8, spawnPattern: 'smooth', patienceWindowSeconds: 40, priceCeilingMultiplier: 0.9,
    tasteBias: { black_milk_tea: 1.5, thai_tea: 1.3 }, elasticity: 0.3,
    pin: { x: 55, y: 16 }, blurb: 'Tourist foot traffic: high volume, lower ticket. Classics tip +10% unmodified.',
    catering: false, heritageBonus: true, baseProfitability: 1.2,
  },
  {
    id: 'sunset', cityId: 'sf', name: 'Sunset / Richmond', emoji: '🌅', unlockCost: 30000, requiredLevel: 1, requiredRating: 4.0, rentPerHour: 18,
    spawnIntervalMultiplier: 1.2, spawnPattern: 'slow_steady', patienceWindowSeconds: 55, priceCeilingMultiplier: 1.0,
    tasteBias: { taro: 1.3, black_milk_tea: 1.2 }, elasticity: 0.35,
    pin: { x: 16, y: 40 }, blurb: 'Reputation-gated (4.0★). Patient regulars, loyalty tips, family multi-cup orders.',
    catering: true, loyalty: true, baseProfitability: 0.9,
  },
  {
    id: 'la', cityId: 'la', name: 'Los Angeles', emoji: '🌴', unlockCost: 75000, requiredLevel: 12, requiresAllSF: true, rentPerHour: 35,
    spawnIntervalMultiplier: 1 / 1.15, spawnPattern: 'smooth', patienceWindowSeconds: 40, priceCeilingMultiplier: 1.1,
    tasteBias: { fruit_tea: 1.5, strawberry_basil: 1.5 }, elasticity: 0.5,
    pin: { x: 14, y: 60 }, blurb: 'Busy & Instagram-driven. Photogenic orders tip +25%. Requires all 4 SF neighborhoods.',
    catering: false, baseProfitability: 1.5,
  },
  {
    id: 'nyc', cityId: 'nyc', name: 'New York', emoji: '🗽', unlockCost: 400000, requiredLevel: 25, requiresNode: 'la', rentPerHour: 60,
    spawnIntervalMultiplier: 1 / 1.3, spawnPattern: 'burst', patienceWindowSeconds: 30, priceCeilingMultiplier: 1.25,
    tasteBias: { black_milk_tea: 1.3, thai_tea: 1.2, cold_brew_boba: 1.4 }, elasticity: 0.45,
    pin: { x: 87, y: 38 }, blurb: 'High volume, subway rush-hour bursts, very impatient.',
    catering: false, baseProfitability: 2.0,
  },
];

export const NODE_ADJACENCY: Record<NodeId, NodeId[]> = {
  mission: ['soma', 'sunset', 'chinatown'],
  soma: ['mission', 'chinatown'],
  chinatown: ['soma', 'mission'],
  sunset: ['mission'],
  la: ['nyc'],
  nyc: ['la'],
};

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
  maxLevel: number;
}

export const FRANCHISE_PERKS: PerkDef[] = [
  { id: 'global_revenue', name: 'Franchise Brand Power', emoji: '📈', desc: '+1% global revenue per level (repeatable)', cost: 1, maxLevel: 0 },
  { id: 'staff_floor', name: 'Staff Training Program', emoji: '🎓', desc: '+5% base staff efficiency per level', cost: 3, maxLevel: 4 },
  { id: 'night_market', name: 'Night Market Cart', emoji: '🏮', desc: 'Store archetype: +10% tips everywhere', cost: 5, maxLevel: 1 },
  { id: 'mall_kiosk', name: 'Mall Kiosk', emoji: '🛍️', desc: 'Store archetype: +15% customer spawn rate', cost: 8, maxLevel: 1 },
  { id: 'airport_kiosk', name: 'Airport Kiosk', emoji: '✈️', desc: 'Store archetype: +25% prices, -20% patience', cost: 12, maxLevel: 1 },
  { id: 'seed_capital', name: 'Seed Capital', emoji: '💰', desc: 'Start each prestige with +$500 per level', cost: 2, maxLevel: 10 },
];

export interface IngredientDef {
  id: string;
  name: string;
  emoji: string;
  startStock: number;
  baseRestockCost: number;
  restockAmount: number;
  shelfLifeHours: number;      // game hours (1 game hour = 1 real minute)
  leadTimeHours: number;       // standard restock lead time
  bulkLeadTimeHours: number;   // bulk restock lead time
  bulkDiscount: number;        // e.g. 0.15
}

export const INGREDIENT_DEFS: IngredientDef[] = [
  { id: 'tea', name: 'Tea Base (brewed)', emoji: '🍃', startStock: 50, baseRestockCost: 10, restockAmount: 50, shelfLifeHours: 24, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'milk', name: 'Milk', emoji: '🥛', startStock: 50, baseRestockCost: 8, restockAmount: 50, shelfLifeHours: 48, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'sugar', name: 'Housemade Syrup', emoji: '🍬', startStock: 50, baseRestockCost: 5, restockAmount: 50, shelfLifeHours: 72, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'ice', name: 'Ice', emoji: '🧊', startStock: 50, baseRestockCost: 4, restockAmount: 50, shelfLifeHours: 96, leadTimeHours: 0.5, bulkLeadTimeHours: 4, bulkDiscount: 0.1 },
  { id: 'fruit_puree', name: 'Fresh Fruit Purée', emoji: '🍑', startStock: 30, baseRestockCost: 14, restockAmount: 30, shelfLifeHours: 12, leadTimeHours: 2, bulkLeadTimeHours: 8, bulkDiscount: 0.2 },
  { id: 'tapioca', name: 'Tapioca Pearls', emoji: '⚫', startStock: 30, baseRestockCost: 12, restockAmount: 30, shelfLifeHours: 8, leadTimeHours: 0.5, bulkLeadTimeHours: 4, bulkDiscount: 0.25 },
  { id: 'popping', name: 'Popping Boba', emoji: '🫧', startStock: 30, baseRestockCost: 14, restockAmount: 30, shelfLifeHours: 48, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'grass_jelly', name: 'Grass Jelly', emoji: '🟩', startStock: 30, baseRestockCost: 12, restockAmount: 30, shelfLifeHours: 24, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'pudding', name: 'Pudding', emoji: '🍮', startStock: 30, baseRestockCost: 15, restockAmount: 30, shelfLifeHours: 24, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'aloe', name: 'Aloe Vera', emoji: '🌵', startStock: 30, baseRestockCost: 13, restockAmount: 30, shelfLifeHours: 48, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'cheese_foam', name: 'Cheese Foam', emoji: '☁️', startStock: 30, baseRestockCost: 18, restockAmount: 30, shelfLifeHours: 12, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'red_bean', name: 'Red Bean', emoji: '🫘', startStock: 30, baseRestockCost: 13, restockAmount: 30, shelfLifeHours: 48, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'egg_pudding', name: 'Egg Pudding', emoji: '🥚', startStock: 30, baseRestockCost: 16, restockAmount: 30, shelfLifeHours: 24, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'glitter_boba', name: 'Glitter Boba', emoji: '✨', startStock: 30, baseRestockCost: 16, restockAmount: 30, shelfLifeHours: 96, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
  { id: 'almond_jelly', name: 'Almond Jelly', emoji: '🥛', startStock: 30, baseRestockCost: 15, restockAmount: 30, shelfLifeHours: 24, leadTimeHours: 1, bulkLeadTimeHours: 6, bulkDiscount: 0.15 },
];

export interface LeaseDef {
  id: LeaseTerm;
  name: string;
  rentMult: number;
  breakPenaltyMonths: number;
  desc: string;
}

export const LEASES: LeaseDef[] = [
  { id: 'mtm', name: 'Month-to-month', rentMult: 1, breakPenaltyMonths: 0, desc: 'Max flexibility, worst economics.' },
  { id: 'y5', name: '5-year lease', rentMult: 0.8, breakPenaltyMonths: 6, desc: '-20% rent, 6 months rent penalty if abandoned early.' },
  { id: 'y30', name: '30-year lease', rentMult: 0.6, breakPenaltyMonths: 24, desc: '-40% rent, huge break penalty — the only way to get a Flagship Corner Lot (+10% spawn rate).' },
];

export interface LoanTermDef { months: number; apr: number; name: string }
export const LOAN_TERMS: LoanTermDef[] = [
  { months: 6, apr: 0.12, name: '6-month @ 12% APR' },
  { months: 12, apr: 0.08, name: '12-month @ 8% APR' },
  { months: 36, apr: 0.055, name: '36-month @ 5.5% APR' },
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
export const MAX_SHOPS_PER_NODE = 3;
export const BASE_MENU_SLOTS = 6;
export const MENU_CHANGE_COST = 250;
export const MENU_CHANGE_COOLDOWN_HOURS = 2; // game hours
export const OFF_MENU_CHANCE = 0.05;
export const OFF_MENU_CRAFT_PENALTY = 0.15;
export const MARKET_RESEARCH_COST = 5000;
export const MARKET_RESEARCH_HOURS = 12; // pauses rival interest growth this long
export const RIVAL_SIPHON = 0.4;
export const RIVAL_CONTEST_MARKUP = 1.5;
export const LOAN_CYCLE_HOURS = 6; // one "month" of debt service
export const LOAN_MIN_RATING = 3.0;
export const LOAN_MIN_REVENUE = 2000; // trailing revenue needed for credit line
export const FRANCHISE_FEE = 50000;
export const FRANCHISE_ROYALTY = 0.08;
export const FRANCHISE_EFFICIENCY = 0.65;
export const FRANCHISE_MIN_LEVEL = 20;
export const TRAINING_PACKAGE_COST = 15000;
export const FRANCHISE_UNLOCK_DISCOUNT = 0; // franchisee pays the fee; node still must be unlocked
export const EQUITY_VALUATION_MULT = 8;
export const EQUITY_MIN_VALUATION = 1_000_000;

export const SHOP_NAMES: Record<NodeId, string[]> = {
  mission: ['Valencia St', '24th St', 'Dolores'],
  soma: ['Yerba Buena', '2nd St', 'Folsom'],
  chinatown: ['Grant Ave', 'Stockton St', 'Portsmouth Sq'],
  sunset: ['Irving St', 'Clement St', 'Noriega'],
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

export function restockCost(baseCost: number, restocks: number, storageTier: number, costMult: number): number {
  const discount = 1 - 0.05 * storageTier;
  return Math.max(1, Math.floor(baseCost * Math.pow(1.03, restocks) * discount * costMult));
}

export function nodeShopCost(shopsInNode: number): number {
  return Math.floor(20000 * Math.pow(2.2, shopsInNode));
}
