import { useState } from 'react';
import { useGame, unlockedBases, menuSlots, menuFitScore, sourcingDef, nodeOf } from '../game/store';
import { BASES, SOURCING_TIERS, MENU_CHANGE_COST, MENU_CHANGE_COOLDOWN_HOURS } from '../game/data';
import type { BaseId, SourcingTier } from '../game/types';
import { fmtMoney } from './format';

export function MenuPanel() {
  const state = useGame();
  const requestMenuChange = useGame((s) => s.requestMenuChange);
  const setSourcing = useGame((s) => s.setSourcing);
  const setPriceMultiplier = useGame((s) => s.setPriceMultiplier);
  const shop = state.shops.find((sh) => sh.id === state.activeShopId)!;
  const node = nodeOf(shop);
  const [draft, setDraft] = useState<BaseId[] | null>(null);

  const all = unlockedBases(state);
  const slots = menuSlots(shop);
  const fit = menuFitScore(shop, state);
  const current = draft ?? shop.menu.filter((b) => all.includes(b));
  const src = sourcingDef(shop);

  const toggle = (b: BaseId) => {
    const base = draft ?? [...current];
    setDraft(base.includes(b) ? base.filter((x) => x !== b) : base.length < slots ? [...base, b] : base);
  };

  const pendingUntil = shop.pendingMenu ? Math.max(0, shop.menuChangeReadyAt - Date.now()) : 0;

  return (
    <div className="panel">
      <h2>📋 Menu Board — {shop.name}</h2>
      <p className="hint">
        Featured recipes: {current.length}/{slots} slots. Menu fit for {node.name}: <b>{Math.round(fit * 100)}%</b> — a well-curated
        local menu boosts spawn rate and craft quality. Off-menu requests (~5%) craft at a penalty.
      </p>
      <div className="topping-grid">
        {all.map((id) => {
          const b = BASES.find((x) => x.id === id)!;
          const bias = node.tasteBias[id] ?? 1;
          return (
            <button key={id} className={`chip topping ${current.includes(id) ? 'selected' : ''}`} onClick={() => toggle(id)}>
              {b.emoji} {b.name} {bias > 1 && <span title="Local favorite">🔥</span>}
            </button>
          );
        })}
      </div>
      {shop.pendingMenu ? (
        <div className="hint">🖨️ New menu printing — live in {(pendingUntil / 1000).toFixed(0)}s.</div>
      ) : (
        <button
          className="btn primary"
          disabled={!draft || draft.length === 0 || state.cash < MENU_CHANGE_COST}
          onClick={() => { if (draft) { requestMenuChange(draft); setDraft(null); } }}
        >
          Print new menu — {fmtMoney(MENU_CHANGE_COST)} (takes {MENU_CHANGE_COOLDOWN_HOURS} game hrs)
        </button>
      )}

      <h2>🫖 Ingredient Sourcing</h2>
      <div className="card-list">
        {SOURCING_TIERS.map((t) => {
          const locked = state.level < t.unlockLevel;
          return (
            <div key={t.id} className={`card ${src.id === t.id ? 'low-stock' : ''}`}>
              <div className="card-title">{t.emoji} {t.name} {src.id === t.id && <span className="lvl">ACTIVE</span>}</div>
              <div className="card-desc">{t.desc}</div>
              <button className="btn small" disabled={locked || src.id === t.id} onClick={() => setSourcing(t.id as SourcingTier)}>
                {locked ? `Unlocks at Lv ${t.unlockLevel} 🔒` : src.id === t.id ? 'Selected' : 'Switch'}
              </button>
            </div>
          );
        })}
      </div>

      <h2>💲 Dynamic Pricing</h2>
      <p className="hint">
        Price multiplier: <b>{shop.priceMultiplier.toFixed(2)}x</b>. Higher prices per drink, but demand drops with this
        neighborhood's elasticity ({node.elasticity}). Estimated demand: {Math.round(Math.max(0.2, 1 - node.elasticity * (shop.priceMultiplier - 1)) * 100)}%.
      </p>
      <input
        type="range" min={0.8} max={1.5} step={0.05}
        value={shop.priceMultiplier}
        onChange={(e) => setPriceMultiplier(Number(e.target.value))}
        style={{ width: '100%' }}
      />
    </div>
  );
}
