import { useEffect, useRef, useState } from 'react';
import { useGame, brewTimeFor, shakeWindow, hasIngredientsFor } from '../game/store';
import { BASES, TOPPINGS, ICE_LABELS, SWEETNESS_LEVELS, ICE_LEVELS } from '../game/data';
import type { Customer, IceLevel, SweetnessLevel, StationId } from '../game/types';

function orderText(c: Customer): string {
  const base = BASES.find((b) => b.id === c.order.base)!;
  const tops = c.order.toppings.map((t) => TOPPINGS.find((d) => d.id === t)!.name).join(', ');
  return `${base.emoji} ${base.name} · ${c.order.sweetness}% sweet · ${ICE_LABELS[c.order.ice]}${tops ? ' · ' + tops : ''}`;
}

function CustomerCard({ c, active, crafting }: { c: Customer; active: boolean; crafting: boolean }) {
  const startCraft = useGame((s) => s.startCraft);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);
  const pct = Math.max(0, (c.patience / c.maxPatience) * 100);
  const canStart = hasIngredientsFor(shop, c.order);
  return (
    <div className={`customer ${crafting ? 'crafting' : ''} ${c.vip ? 'vip' : ''}`}>
      <div className="customer-head">
        <span className="customer-emoji">{c.emoji}</span>
        <span className="customer-name">{c.name}{c.vip ? ' 👑 VIP' : ''}{c.order.picky ? ' 🔍 picky' : ''}{c.photogenic ? ' 📸' : ''}{c.order.offMenu ? ' 🚫 off-menu' : ''}</span>
      </div>
      <div className="customer-order">{orderText(c)}</div>
      {c.catering > 0 && (
        <div className="customer-order">🏢 {c.catering >= 8 ? 'Catering' : 'Family'} order: {c.cateringDone}/{c.catering} drinks · full batch pays 1.5x</div>
      )}
      <div className="patience-bar">
        <div className={`patience-fill ${pct < 30 ? 'low' : ''}`} style={{ width: `${pct}%` }} />
      </div>
      {active && !crafting && (
        <button className="btn small" onClick={() => startCraft(c.id)} disabled={!canStart}>
          {canStart ? (c.catering > 0 ? `Make drink ${c.cateringDone + 1}/${c.catering}` : 'Make drink') : 'Out of stock — order a delivery!'}
        </button>
      )}
      {crafting && <div className="crafting-tag">🧋 making…</div>}
    </div>
  );
}

function MixStation() {
  const lockMix = useGame((s) => s.lockMix);
  const craft = useGame((s) => s.craft);
  const customer = useGame((s) => s.customers.find((c) => c.id === s.craft?.customerId));
  const [sweetness, setSweetness] = useState<SweetnessLevel>(100);
  const [ice, setIce] = useState<IceLevel>('regular');
  const [marker, setMarker] = useState(0);
  const dir = useRef(1);

  useEffect(() => {
    const id = setInterval(() => {
      setMarker((m) => {
        let next = m + dir.current * 4;
        if (next >= 100) { next = 100; dir.current = -1; }
        if (next <= 0) { next = 0; dir.current = 1; }
        return next;
      });
    }, 30);
    return () => clearInterval(id);
  }, []);

  if (!craft || !customer) return null;
  const lock = () => {
    const accuracy = 1 - Math.abs(marker - 50) / 50; // center = perfect
    lockMix(sweetness, ice, Math.max(0, accuracy));
  };

  return (
    <div className="station-panel">
      <h3>🥛 Mix Station</h3>
      <p className="hint">Order: {customer.order.sweetness}% sweet, {ICE_LABELS[customer.order.ice]}. Lock the slider near the center for best quality!</p>
      <div className="mix-row">
        <label>Sweetness:</label>
        {SWEETNESS_LEVELS.map((v) => (
          <button key={v} className={`chip ${sweetness === v ? 'selected' : ''}`} onClick={() => setSweetness(v)}>{v}%</button>
        ))}
      </div>
      <div className="mix-row">
        <label>Ice:</label>
        {ICE_LEVELS.map((v) => (
          <button key={v} className={`chip ${ice === v ? 'selected' : ''}`} onClick={() => setIce(v)}>{ICE_LABELS[v]}</button>
        ))}
      </div>
      <div className="slider-track">
        <div className="slider-target" />
        <div className="slider-marker" style={{ left: `${marker}%` }} />
      </div>
      <button className="btn primary" onClick={lock}>Lock Mix!</button>
    </div>
  );
}

function ShakeStation() {
  const finishShake = useGame((s) => s.finishShake);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);
  const [holding, setHolding] = useState(false);
  const [held, setHeld] = useState(0);
  const startRef = useRef(0);
  const target = 2.5;
  const window = shakeWindow(shop);

  useEffect(() => {
    if (!holding) return;
    const id = setInterval(() => setHeld((performance.now() - startRef.current) / 1000), 50);
    return () => clearInterval(id);
  }, [holding]);

  const start = () => { startRef.current = performance.now(); setHeld(0); setHolding(true); };
  const stop = () => {
    if (!holding) return;
    setHolding(false);
    const duration = (performance.now() - startRef.current) / 1000;
    const err = Math.abs(duration - target);
    const accuracy = err <= window ? 1 : Math.max(0, 1 - (err - window) / 1.5);
    finishShake(accuracy);
  };

  return (
    <div className="station-panel">
      <h3>🥤 Shake Station</h3>
      <p className="hint">Hold the shaker for {target}s (±{window.toFixed(1)}s window). Release at the right moment!</p>
      <div className="shake-meter">
        <div className="shake-fill" style={{ width: `${Math.min(100, (held / (target * 1.6)) * 100)}%` }} />
        <div className="shake-target-zone" style={{ left: `${((target - window) / (target * 1.6)) * 100}%`, width: `${((2 * window) / (target * 1.6)) * 100}%` }} />
      </div>
      <div className="shake-time">{held.toFixed(2)}s</div>
      <button
        className={`btn primary shake-btn ${holding ? 'shaking' : ''}`}
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
      >
        {holding ? '🧋 SHAKING…' : 'Hold to Shake'}
      </button>
    </div>
  );
}

function ToppingStation() {
  const craft = useGame((s) => s.craft);
  const customer = useGame((s) => s.customers.find((c) => c.id === s.craft?.customerId));
  const addTopping = useGame((s) => s.addTopping);
  const finishToppings = useGame((s) => s.finishToppings);
  const level = useGame((s) => s.level);
  if (!craft || !customer) return null;
  const available = TOPPINGS.filter((t) => t.unlockLevel <= level);
  return (
    <div className="station-panel">
      <h3>🍮 Topping Station</h3>
      <p className="hint">Order needs: {customer.order.toppings.map((t) => TOPPINGS.find((d) => d.id === t)!.name).join(', ') || 'no toppings'}</p>
      <div className="topping-grid">
        {available.map((t) => (
          <button
            key={t.id}
            className={`chip topping ${craft.toppingsAdded.includes(t.id) ? 'selected' : ''}`}
            onClick={() => addTopping(t.id)}
          >
            {t.emoji} {t.name}
          </button>
        ))}
      </div>
      <div className="hint">Added: {craft.toppingsAdded.length}/3</div>
      <button className="btn primary" onClick={finishToppings}>Done → Seal</button>
    </div>
  );
}

function CraftPanel() {
  const craft = useGame((s) => s.craft);
  const customer = useGame((s) => s.customers.find((c) => c.id === s.craft?.customerId));
  const serve = useGame((s) => s.serve);
  const cancelCraft = useGame((s) => s.cancelCraft);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);

  if (!craft) return null;
  if (!customer) return null;
  const base = BASES.find((b) => b.id === customer.order.base)!;

  return (
    <div className="craft-panel">
      <div className="craft-header">
        <span>Making for {customer.emoji} {customer.name}</span>
        <button className="btn tiny danger" onClick={cancelCraft}>✕ Abandon</button>
      </div>
      <div className="craft-steps">
        {(['brew', 'mix', 'shake', 'topping', 'serve'] as const).map((p) => (
          <span key={p} className={`step ${craft.phase === p ? 'current' : ''}`}>{p}</span>
        ))}
      </div>
      {craft.phase === 'brew' && (
        <div className="station-panel">
          <h3>🫖 Brew Station — {base.name}</h3>
          <div className="brew-bar">
            <div className="brew-fill" style={{ width: `${Math.min(100, (craft.brewProgress / craft.brewTime) * 100)}%` }} />
          </div>
          <p className="hint">Steeping… {Math.max(0, craft.brewTime - craft.brewProgress).toFixed(1)}s left (upgrade Brew Station to speed up; brew time was {brewTimeFor(customer.order.base, shop).toFixed(1)}s)</p>
        </div>
      )}
      {craft.phase === 'mix' && <MixStation />}
      {craft.phase === 'shake' && <ShakeStation />}
      {craft.phase === 'topping' && <ToppingStation />}
      {craft.phase === 'serve' && (
        <div className="station-panel">
          <h3>🧋 Seal & Serve</h3>
          <p className="hint">Drink is ready! Serve it before {customer.name}'s patience runs out.</p>
          <button className="btn primary big" onClick={serve}>Serve to {customer.emoji} {customer.name}!</button>
        </div>
      )}
    </div>
  );
}

const STATION_LABELS: Record<StationId, string> = { brew: '🫖 Brew', mix: '🥛 Mix', shake: '🥤 Shake', topping: '🍮 Topping', serve: '🧋 Serve' };

export function ShopView() {
  const customers = useGame((s) => s.customers);
  const craft = useGame((s) => s.craft);
  const log = useGame((s) => s.log);
  const walkAways = useGame((s) => s.walkAways);
  const drinksServed = useGame((s) => s.drinksServed);
  const shop = useGame((s) => s.shops.find((sh) => sh.id === s.activeShopId)!);
  const cleanStation = useGame((s) => s.cleanStation);
  const idleShops = useGame((s) => s.shops.filter((sh) => sh.id !== s.activeShopId));

  return (
    <div className="shop-view">
      {shop.dirtyStations.length > 0 && (
        <div className="dirty-banner">
          {shop.dirtyStations.map((st) => (
            <button key={st} className="btn small warning" onClick={() => cleanStation(st)}>
              🧽 Clean {STATION_LABELS[st]} (-20% speed)
            </button>
          ))}
        </div>
      )}
      <div className="queue-section">
        <h2>Customer Queue ({customers.length})</h2>
        <div className="queue">
          {customers.length === 0 && <div className="empty-queue">Waiting for customers…</div>}
          {customers.map((c) => (
            <CustomerCard key={c.id} c={c} active={!craft} crafting={craft?.customerId === c.id} />
          ))}
        </div>
      </div>
      <CraftPanel />
      <div className="stats-row">
        <span>🧋 Served: {drinksServed}</span>
        <span>😡 Walk-aways: {walkAways}</span>
        {idleShops.length > 0 && <span>🏪 {idleShops.length} other shop(s) earning idle income</span>}
      </div>
      <div className="log">
        {log.map((line, i) => <div key={i} className="log-line">{line}</div>)}
      </div>
    </div>
  );
}

