import { useGame } from '../game/store';
import { FRANCHISE_PERKS, PRESTIGE_LEVEL_REQ, PRESTIGE_CASH_REQ } from '../game/data';
import { fmtMoney } from './format';

export function FranchisePanel() {
  const state = useGame();
  const prestige = useGame((s) => s.prestige);
  const buyPerk = useGame((s) => s.buyPerk);

  const eligible = state.level >= PRESTIGE_LEVEL_REQ || state.cash >= PRESTIGE_CASH_REQ;
  const bpOnPrestige = Math.floor(Math.sqrt(state.lifetimeCash / 1_000_000));

  return (
    <div className="panel">
      <h2>🏆 Franchise (Prestige)</h2>
      <div className="card">
        <div className="card-desc">
          Reset cash, staff, upgrades, and locations for permanent <b>Boba Points</b>.
          Player level, cosmetics, pearls, and perks persist.
        </div>
        <div className="card-desc">
          Requires: Level ≥ {PRESTIGE_LEVEL_REQ} or Cash ≥ {fmtMoney(PRESTIGE_CASH_REQ)}.
          Lifetime earnings: {fmtMoney(state.lifetimeCash)} → would earn <b>{bpOnPrestige} BP</b>.
        </div>
        <button
          className="btn danger"
          disabled={!eligible || bpOnPrestige < 1}
          onClick={() => { if (confirm(`Franchise now for ${bpOnPrestige} BP? This resets your shops!`)) prestige(); }}
        >
          🏆 Franchise for {bpOnPrestige} BP
        </button>
      </div>

      <h2>🧋 Franchise Perks — {state.bp} BP available</h2>
      <div className="card-list">
        {FRANCHISE_PERKS.map((p) => {
          const lvl = state.franchisePerks[p.id] ?? 0;
          const maxed = p.maxLevel > 0 && lvl >= p.maxLevel;
          return (
            <div key={p.id} className="card">
              <div className="card-title">{p.emoji} {p.name} {lvl > 0 && <span className="lvl">Lv {lvl}{p.maxLevel > 0 ? `/${p.maxLevel}` : ''}</span>}</div>
              <div className="card-desc">{p.desc}</div>
              <button className="btn small" disabled={maxed || state.bp < p.cost} onClick={() => buyPerk(p.id)}>
                {maxed ? 'Maxed' : `${p.cost} BP`}
              </button>
            </div>
          );
        })}
      </div>
      <div className="hint">Prestiges so far: {state.prestigeCount}</div>
    </div>
  );
}
