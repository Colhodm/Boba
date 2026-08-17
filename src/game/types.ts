export type IngredientId = 'tea' | 'milk' | 'sugar' | 'ice' | 'tapioca' | 'popping' | 'grass_jelly' | 'pudding' | 'aloe' | 'cheese_foam' | 'red_bean' | 'egg_pudding' | 'glitter_boba' | 'oat_milk';

export type BaseId = 'black_milk_tea' | 'thai_tea' | 'taro' | 'matcha' | 'brown_sugar' | 'fruit_tea' | 'cheese_foam_series' | 'uji_matcha' | 'strawberry_basil' | 'cold_brew_boba';

export type ToppingId = 'tapioca' | 'popping' | 'grass_jelly' | 'pudding' | 'aloe' | 'cheese_foam' | 'red_bean' | 'egg_pudding' | 'glitter_boba';

export type CityId = 'sf' | 'la' | 'nyc';

export type StaffRole = 'barista' | 'shaker' | 'topper' | 'cashier' | 'cleaner';

export type UpgradeId = 'brew_tier' | 'shaker_tier' | 'counter' | 'storage' | 'register' | 'decor';

export type StationId = 'brew' | 'mix' | 'shake' | 'topping' | 'serve';

export type SweetnessLevel = 0 | 25 | 50 | 75 | 100 | 125;
export type IceLevel = 'none' | 'less' | 'regular' | 'extra';

export interface DrinkOrder {
  base: BaseId;
  sweetness: SweetnessLevel;
  ice: IceLevel;
  toppings: ToppingId[];
  picky: boolean;
}

export interface Customer {
  id: number;
  name: string;
  emoji: string;
  order: DrinkOrder;
  patience: number;
  maxPatience: number;
  vip: boolean;
  photogenic: boolean;
}

export type CraftPhase = 'brew' | 'mix' | 'shake' | 'topping' | 'serve';

export interface CraftState {
  customerId: number;
  phase: CraftPhase;
  brewProgress: number;
  brewTime: number;
  sweetnessSet: SweetnessLevel | null;
  iceSet: IceLevel | null;
  mixAccuracy: number;
  shakeAccuracy: number;
  toppingsAdded: ToppingId[];
  startedAt: number;
}

export interface Shop {
  id: number;
  cityId: CityId;
  name: string;
  ingredients: Record<string, { stock: number; restocks: number }>;
  staff: Record<StaffRole, number>; // 0 = not hired, 1+ = level
  upgrades: Record<UpgradeId, number>;
  equipmentTiers: number[]; // owned fancy equipment tiers (2..5)
  dirtyStations: StationId[];
  drinksSinceClean: number;
  ratingSum: number;
  ratingCount: number;
}

export interface GameState {
  cash: number;
  pearls: number;
  bp: number;
  xp: number;
  level: number;
  lifetimeCash: number;
  prestigeCount: number;
  shops: Shop[];
  activeShopId: number;
  unlockedCities: CityId[];
  franchisePerks: Record<string, number>;
  customers: Customer[];
  craft: CraftState | null;
  walkAways: number;
  drinksServed: number;
  lastSeen: number;
  lastRentAt: number;
  nextCustomerId: number;
  nextShopId: number;
  spawnTimer: number;
  burstQueue: number;
  offlineEarnings: number | null;
  log: string[];
}
