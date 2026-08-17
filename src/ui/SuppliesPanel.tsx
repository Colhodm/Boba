import { useGame } from '../game/store';
import { INGREDIENT_DEFS, restockCost } from '../game/data';
import { fmtMoney } from './format';

export function SuppliesPanel() {
  const cash = useGame((s) => s.cash);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);
  const restock = useGame((s) => s.restock);

  return (
    <div className="panel">
      <h2>📦 Supplies — {shop.name}</h2>
      <p className="hint">Running out of an ingredient blocks any order that needs it. Restock costs rise 3% per restock (Storage upgrades give bulk discounts).</p>
      <div className="card-list">
        {INGREDIENT_DEFS.map((d) => {
          const ing = shop.ingredients[d.id];
          if (!ing) return null;
          const cost = restockCost(d.baseRestockCost, ing.restocks, shop.upgrades.storage);
          const cap = d.startStock + 50 + 50 * shop.upgrades.storage;
          const low = ing.stock <= 5;
          return (
            <div key={d.id} className={`card ${low ? 'low-stock' : ''}`}>
              <div className="card-title">{d.emoji} {d.name}</div>
              <div className="card-desc">Stock: {ing.stock}/{cap} {low && '⚠️ LOW'}</div>
              <button className="btn small" disabled={cash < cost || ing.stock >= cap} onClick={() => restock(d.id)}>
                +{d.restockAmount} for {fmtMoney(cost)}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
