import { useGame, stockOf, sourcingDef } from '../game/store';
import { INGREDIENT_DEFS, restockCost, gameHoursToMs } from '../game/data';
import { fmtMoney } from './format';

export function SuppliesPanel() {
  const cash = useGame((s) => s.cash);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);
  const restock = useGame((s) => s.restock);
  const src = sourcingDef(shop);
  const now = Date.now();

  return (
    <div className="panel">
      <h2>📦 Supplies — {shop.name}</h2>
      <p className="hint">
        Fresh ingredients spoil (this is an artisan shop!). Restocks are <b>deliveries with lead times</b>, not instant —
        forecast ahead of a rush. Bulk orders are cheaper but slower. Sourcing: {src.emoji} {src.name}
        ({src.costMult}x cost). Spoilage wasted so far: {fmtMoney(shop.spoilageWasted)}.
      </p>
      <div className="card-list">
        {INGREDIENT_DEFS.map((d) => {
          const ing = shop.ingredients[d.id];
          if (!ing) return null;
          const stock = stockOf(shop, d.id);
          const cost = restockCost(d.baseRestockCost, ing.restocks, shop.upgrades.storage, src.costMult);
          const bulkCost = Math.floor(cost * (1 - d.bulkDiscount));
          const cap = d.startStock + 50 + 50 * shop.upgrades.storage;
          const low = stock <= 5;
          const incoming = ing.pending.reduce((s, p) => s + p.qty, 0);
          const nextArrival = ing.pending.length > 0 ? Math.min(...ing.pending.map((p) => p.arrivesAt)) : null;
          const soonest = ing.lots.length > 0 ? Math.min(...ing.lots.map((l) => l.expiresAt)) : null;
          const expiringQty = soonest ? ing.lots.filter((l) => l.expiresAt === soonest).reduce((s, l) => s + l.qty, 0) : 0;
          const burnPerMin = ing.consumedRecent / 5; // rough trailing per-minute burn
          return (
            <div key={d.id} className={`card ${low ? 'low-stock' : ''}`}>
              <div className="card-title">{d.emoji} {d.name}</div>
              <div className="card-desc">
                Stock: {stock}/{cap} {low && '⚠️ LOW'}
                {incoming > 0 && nextArrival && <> · 🚚 +{incoming} in {Math.max(0, (nextArrival - now) / 1000).toFixed(0)}s</>}
              </div>
              <div className="card-desc">
                {soonest && expiringQty > 0 && <>⏳ {expiringQty} expire in {Math.max(0, (soonest - now) / 60000).toFixed(0)}m · </>}
                📈 burn ~{burnPerMin.toFixed(1)}/min · shelf {d.shelfLifeHours}h · lead {d.leadTimeHours}h
              </div>
              <div className="mix-row">
                <button className="btn small" disabled={cash < cost || stock + incoming >= cap} onClick={() => restock(d.id, false)}>
                  +{d.restockAmount} · {fmtMoney(cost)} · {(gameHoursToMs(d.leadTimeHours) / 1000).toFixed(0)}s
                </button>
                <button className="btn small" disabled={cash < bulkCost || stock + incoming >= cap} onClick={() => restock(d.id, true)}>
                  Bulk +{d.restockAmount} · {fmtMoney(bulkCost)} · {(gameHoursToMs(d.bulkLeadTimeHours) / 1000).toFixed(0)}s
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
