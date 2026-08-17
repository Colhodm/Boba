export type IngredientId = 'tea' | 'milk' | 'sugar' | 'ice' | 'tapioca' | 'popping' | 'grass_jelly' | 'pudding' | 'aloe' | 'cheese_foam' | 'red_bean' | 'egg_pudding' | 'glitter_boba' | 'almond_jelly' | 'fruit_puree' | 'syrup';

export type BaseId = 'black_milk_tea' | 'thai_tea' | 'taro' | 'matcha' | 'brown_sugar' | 'fruit_tea' | 'cheese_foam_series' | 'uji_matcha' | 'strawberry_basil' | 'cold_brew_boba';

export type ToppingId = 'tapioca' | 'popping' | 'grass_jelly' | 'pudding' | 'aloe' | 'cheese_foam' | 'red_bean' | 'egg_pudding' | 'glitter_boba' | 'almond_jelly';

export type NodeId = 'mission' | 'soma' | 'chinatown' | 'sunset' | 'la' | 'nyc';
export type CityId = 'sf' | 'la' | 'nyc';

export type StaffRole = 'barista' | 'shaker' | 'topper' | 'cashier' | 'cleaner';

export type UpgradeId = 'brew_tier' | 'shaker_tier' | 'counter' | 'storage' | 'register' | 'decor' | 'menu_board';

export type StationId = 'brew' | 'mix' | 'shake' | 'topping' | 'serve';

export type SourcingTier = 'powdered' | 'fresh' | 'single_origin';

export type LeaseTerm = 'mtm' | 'y5' | 'y30';

export type SweetnessLevel = 0 | 25 | 50 | 75 | 100 | 125;
export type IceLevel = 'none' | 'less' | 'regular' | 'extra';

export interface DrinkOrder {
  base: BaseId;
  sweetness: SweetnessLevel;
  ice: IceLevel;
  toppings: ToppingId[];
  picky: boolean;
  offMenu: boolean;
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
  catering: number; // 0 = normal, >0 = number of drinks in catering batch
  cateringDone: number;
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

export interface StockLot { qty: number; expiresAt: number }
export interface PendingOrder { qty: number; arrivesAt: number; cost: number }

export interface IngredientState {
  lots: StockLot[];
  pending: PendingOrder[];
  restocks: number;
  consumedRecent: number; // trailing consumption counter for forecast
}

export interface Shop {
  id: number;
  nodeId: NodeId;
  name: string;
  ingredients: Record<string, IngredientState>;
  staff: Record<StaffRole, number>;
  upgrades: Record<UpgradeId, number>;
  equipmentTiers: number[];
  dirtyStations: StationId[];
  drinksSinceClean: number;
  ratingSum: number;
  ratingCount: number;
  sourcing: SourcingTier;
  menu: BaseId[]; // featured bases
  menuChangeReadyAt: number; // timestamp when a pending menu change applies
  pendingMenu: BaseId[] | null;
  priceMultiplier: number; // 0.8 - 1.5 dynamic pricing slider
  lease: LeaseTerm;
  flagship: boolean;
  spoilageWasted: number;
}

export interface Loan {
  id: number;
  principal: number;
  remaining: number;
  apr: number;
  termMonths: number;
  paymentPerCycle: number;
  nextPaymentAt: number;
  missedConsecutive: number;
}

export interface FranchiseState {
  efficiency: number; // 0.65 base
  trailingRevenue: number;
}

export interface RivalState {
  interest: Record<string, number>; // nodeId -> 0..100 for unowned nodes
  owned: string[]; // rival-claimed nodes
  researchCooldownUntil: Record<string, number>;
}

export interface EquityState {
  founderPct: number; // 100 at start
  rounds: number;
  ousted: boolean;
  cashedOut: number;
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
  unlockedNodes: NodeId[];
  franchisedNodes: Record<string, FranchiseState>;
  franchisePerks: Record<string, number>;
  customers: Customer[];
  craft: CraftState | null;
  walkAways: number;
  drinksServed: number;
  lastSeen: number;
  lastRentAt: number;
  nextCustomerId: number;
  nextShopId: number;
  nextLoanId: number;
  spawnTimer: number;
  burstQueue: number;
  offlineEarnings: number | null;
  log: string[];
  rival: RivalState;
  loans: Loan[];
  revenueRecent: number; // trailing revenue accumulator (decays)
  gameStartedAt: number;
  equity: EquityState;
  cateringSpawnedThisSession: boolean;
}
