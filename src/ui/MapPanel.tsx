import { useGame, idleRatePerSecond, shopRating } from '../game/store';
import { CITIES, cityShopCost, MAX_SHOPS_PER_CITY, MAX_SHOPS_TOTAL } from '../game/data';
import type { CityId } from '../game/types';
import { fmtMoney, stars } from './format';
import { useState } from 'react';

export function MapPanel() {
  const state = useGame();
  const [selected, setSelected] = useState<CityId | null>(null);

  const shopsIn = (cityId: CityId) => state.shops.filter((sh) => sh.cityId === cityId);

  return (
    <div className="panel">
      <h2>🗺️ Locations — US Map</h2>
      <div className="us-map">
        {CITIES.map((c) => {
          const owned = state.unlockedCities.includes(c.id);
          const cityShops = shopsIn(c.id);
          const idlePerHr = cityShops.reduce((sum, sh) => sum + (sh.id === state.activeShopId ? 0 : idleRatePerSecond(sh, state) * 3600), 0);
          return (
            <button
              key={c.id}
              className={`map-pin ${owned ? 'owned' : 'locked'} ${selected === c.id ? 'selected' : ''}`}
              style={{ left: `${c.pin.x}%`, top: `${c.pin.y}%` }}
              onClick={() => setSelected(c.id)}
            >
              <span className="pin-emoji">{c.emoji}</span>
              <span className="pin-label">{c.name}</span>
              {owned && (
                <span className="pin-stats">
                  {cityShops.length} shop{cityShops.length !== 1 ? 's' : ''} · {fmtMoney(idlePerHr)}/hr idle
                </span>
              )}
              {!owned && <span className="pin-stats">🔒 {fmtMoney(c.unlockCost)}</span>}
            </button>
          );
        })}
      </div>

      {selected && <CityPanel cityId={selected} />}

      <div className="hint">
        Rent drains hourly per owned city. Total shops: {state.shops.length}/{MAX_SHOPS_TOTAL}.
        Active-play bonuses only apply to the shop you've flown to.
      </div>
    </div>
  );
}

function CityPanel({ cityId }: { cityId: CityId }) {
  const state = useGame();
  const unlockCity = useGame((s) => s.unlockCity);
  const buyShopInCity = useGame((s) => s.buyShopInCity);
  const flyTo = useGame((s) => s.flyTo);
  const city = CITIES.find((c) => c.id === cityId)!;
  const owned = state.unlockedCities.includes(cityId);
  const cityShops = state.shops.filter((sh) => sh.cityId === cityId);

  if (!owned) {
    const levelOk = state.level >= city.requiredLevel;
    const chainOk = !city.requiresCity || state.unlockedCities.includes(city.requiresCity);
    const cashOk = state.cash >= city.unlockCost;
    return (
      <div className="city-panel">
        <h3>{city.emoji} {city.name} — Expansion</h3>
        <p>{city.blurb}</p>
        <ul className="req-list">
          <li>{cashOk ? '✓' : '✗'} Cost: {fmtMoney(city.unlockCost)}</li>
          <li>{levelOk ? '✓' : '✗'} Shop Level ≥ {city.requiredLevel}</li>
          {city.requiresCity && <li>{chainOk ? '✓' : '✗'} {CITIES.find((c) => c.id === city.requiresCity)!.name} unlocked first</li>}
          <li>Rent: {fmtMoney(city.rentPerHour)}/hr · Patience: {city.patienceWindowSeconds}s · Prices: {city.priceCeilingMultiplier}x{city.spawnPattern === 'burst' ? ' · burst crowds' : ''}</li>
        </ul>
        <button className="btn primary" disabled={!levelOk || !chainOk || !cashOk} onClick={() => unlockCity(cityId)}>
          Open first shop in {city.name} — {fmtMoney(city.unlockCost)}
        </button>
      </div>
    );
  }

  const nextCost = cityShopCost(cityShops.length);
  const canExpand = cityShops.length < MAX_SHOPS_PER_CITY && state.shops.length < MAX_SHOPS_TOTAL;

  return (
    <div className="city-panel">
      <h3>{city.emoji} {city.name} — City Overview</h3>
      <p>{city.blurb}</p>
      <div className="card-list">
        {cityShops.map((sh) => (
          <div key={sh.id} className="card">
            <div className="card-title">🏪 {sh.name} {sh.id === state.activeShopId && <span className="lvl">ACTIVE</span>}</div>
            <div className="card-desc">
              {stars(shopRating(sh))} · idle {fmtMoney(sh.id === state.activeShopId ? 0 : idleRatePerSecond(sh, state) * 3600)}/hr
            </div>
            {sh.id !== state.activeShopId && (
              <button className="btn small" onClick={() => flyTo(sh.id)}>✈️ Fly here</button>
            )}
          </div>
        ))}
      </div>
      {canExpand && (
        <button className="btn" disabled={state.cash < nextCost} onClick={() => buyShopInCity(cityId)}>
          Open another {city.name} location — {fmtMoney(nextCost)}
        </button>
      )}
    </div>
  );
}
