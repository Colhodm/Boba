import { useGame, nodeOf } from '../game/store';
import { STAFF, UPGRADES, EQUIPMENT_TIERS, staffCost, upgradeCost } from '../game/data';
import { fmtMoney } from './format';

export function UpgradesPanel() {
  const cash = useGame((s) => s.cash);
  const level = useGame((s) => s.level);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);
  const shops = useGame((s) => s.shops);
  const hireStaff = useGame((s) => s.hireStaff);
  const buyUpgrade = useGame((s) => s.buyUpgrade);
  const buyEquipment = useGame((s) => s.buyEquipment);

  const ownedCities = new Set(shops.map((sh) => nodeOf(sh).cityId));
  const maxStaffLevel = level >= 40 ? 3 : level >= 25 ? 2 : level >= 10 ? 1 : 1;

  return (
    <div className="panel">
      <h2>👥 Staff — {shop.name}</h2>
      <div className="card-list">
        {STAFF.map((s) => {
          const lvl = shop.staff[s.role];
          const capped = lvl >= Math.min(s.maxLevel, maxStaffLevel * 3 + 1);
          const cost = staffCost(s, lvl);
          return (
            <div key={s.role} className="card">
              <div className="card-title">{s.emoji} {s.name} {lvl > 0 && <span className="lvl">Lv {lvl}</span>}</div>
              <div className="card-desc">{s.desc}</div>
              <button className="btn small" disabled={cash < cost || capped} onClick={() => hireStaff(s.role)}>
                {capped ? 'Maxed' : lvl === 0 ? `Hire ${fmtMoney(cost)}` : `Upgrade ${fmtMoney(cost)}`}
              </button>
            </div>
          );
        })}
      </div>

      <h2>🛠️ Equipment — {shop.name}</h2>
      <div className="card-list">
        {UPGRADES.map((u) => {
          const tier = shop.upgrades[u.id];
          const cost = upgradeCost(u, tier);
          const maxed = tier >= u.maxTier;
          return (
            <div key={u.id} className="card">
              <div className="card-title">{u.emoji} {u.name} <span className="lvl">Tier {tier}/{u.maxTier}</span></div>
              <div className="card-desc">{u.desc}</div>
              <button className="btn small" disabled={cash < cost || maxed} onClick={() => buyUpgrade(u.id)}>
                {maxed ? 'Maxed' : `Buy ${fmtMoney(cost)}`}
              </button>
            </div>
          );
        })}
      </div>

      <h2>✨ Fancy Equipment (geo-gated)</h2>
      <div className="card-list">
        {EQUIPMENT_TIERS.map((e) => {
          const owned = shop.equipmentTiers.includes(e.tier);
          const cityOk = e.requiresAllCities
            ? ownedCities.has('sf') && ownedCities.has('la') && ownedCities.has('nyc')
            : !e.requiresCity || ownedCities.has(e.requiresCity);
          const levelOk = !e.requiredShopLevel || level >= e.requiredShopLevel;
          const reqText = e.requiresAllCities
            ? 'Requires shops in all 3 cities'
            : `Requires a shop in ${e.requiresCity?.toUpperCase()}${e.requiredShopLevel ? ` + Lv ${e.requiredShopLevel}` : ''}`;
          return (
            <div key={e.tier} className="card">
              <div className="card-title">{e.emoji} Tier {e.tier}: {e.name}</div>
              <div className="card-desc">{e.desc}</div>
              <div className="card-req">{reqText}</div>
              <button className="btn small" disabled={owned || !cityOk || !levelOk || cash < e.cost} onClick={() => buyEquipment(e.tier)}>
                {owned ? 'Installed ✓' : !cityOk || !levelOk ? 'Locked 🔒' : `Buy ${fmtMoney(e.cost)}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
