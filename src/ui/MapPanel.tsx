import { useState } from 'react';
import { useGame, idleRatePerSecond, shopRating, rivalSiphonFor } from '../game/store';
import { NODES, LEASES, nodeShopCost, MAX_SHOPS_PER_NODE, MAX_SHOPS_TOTAL, MARKET_RESEARCH_COST, RIVAL_CONTEST_MARKUP } from '../game/data';
import type { NodeId, LeaseTerm } from '../game/types';
import { fmtMoney, stars } from './format';

const SF_NODES: NodeId[] = ['mission', 'soma', 'chinatown', 'sunset'];

export function MapPanel() {
  const state = useGame();
  const [view, setView] = useState<'us' | 'sf'>('sf');
  const [selected, setSelected] = useState<NodeId | null>('mission');

  const pins = view === 'sf'
    ? NODES.filter((n) => SF_NODES.includes(n.id))
    : NODES.filter((n) => !SF_NODES.includes(n.id));

  return (
    <div className="panel">
      <div className="mix-row">
        <button className={`chip ${view === 'sf' ? 'selected' : ''}`} onClick={() => { setView('sf'); setSelected('mission'); }}>🌉 San Francisco</button>
        <button className={`chip ${view === 'us' ? 'selected' : ''}`} onClick={() => { setView('us'); setSelected('la'); }}>🇺🇸 US Map</button>
      </div>
      <h2>{view === 'sf' ? '🌉 SF Neighborhoods' : '🗺️ US Expansion'}</h2>
      <div className="us-map">
        {view === 'us' && (
          <button className="map-pin owned" style={{ left: '8%', top: '35%' }} onClick={() => setView('sf')}>
            <span className="pin-emoji">🌉</span>
            <span className="pin-label">San Francisco</span>
            <span className="pin-stats">{state.shops.filter((sh) => SF_NODES.includes(sh.nodeId)).length} shops → tap to zoom in</span>
          </button>
        )}
        {pins.map((n) => {
          const owned = state.unlockedNodes.includes(n.id);
          const nodeShops = state.shops.filter((sh) => sh.nodeId === n.id);
          const idlePerHr = nodeShops.reduce((sum, sh) => sum + (sh.id === state.activeShopId ? 0 : idleRatePerSecond(sh, state) * 3600), 0);
          const rivalOwned = state.rival.owned.includes(n.id);
          const interest = state.rival.interest[n.id] ?? 0;
          const franchised = !!state.franchisedNodes[n.id];
          return (
            <button
              key={n.id}
              className={`map-pin ${owned ? 'owned' : 'locked'} ${selected === n.id ? 'selected' : ''}`}
              style={{ left: `${n.pin.x}%`, top: `${n.pin.y}%` }}
              onClick={() => setSelected(n.id)}
            >
              <span className="pin-emoji">{rivalOwned ? '🏴' : n.emoji}</span>
              <span className="pin-label">{n.name}{franchised ? ' 🤝' : ''}</span>
              {owned && <span className="pin-stats">{nodeShops.length} shop{nodeShops.length !== 1 ? 's' : ''} · {fmtMoney(idlePerHr)}/hr idle</span>}
              {!owned && rivalOwned && <span className="pin-stats">🏴 Pearl Palace · contest {fmtMoney(n.unlockCost * RIVAL_CONTEST_MARKUP)}</span>}
              {!owned && !rivalOwned && <span className="pin-stats">🔒 {fmtMoney(n.unlockCost)}{interest > 5 ? ` · rival ${Math.floor(interest)}%` : ''}</span>}
            </button>
          );
        })}
      </div>

      {selected && <NodePanel nodeId={selected} />}

      <div className="hint">
        Total shops: {state.shops.length}/{MAX_SHOPS_TOTAL}. Rent drains hourly per node (lease term matters).
        Rivals ("Pearl Palace") claim nodes when their interest hits 100% — market research pauses them.
      </div>
    </div>
  );
}

function NodePanel({ nodeId }: { nodeId: NodeId }) {
  const state = useGame();
  const unlockNode = useGame((s) => s.unlockNode);
  const buyShopInNode = useGame((s) => s.buyShopInNode);
  const flyTo = useGame((s) => s.flyTo);
  const marketResearch = useGame((s) => s.marketResearch);
  const [lease, setLease] = useState<LeaseTerm>('mtm');
  const node = NODES.find((n) => n.id === nodeId)!;
  const owned = state.unlockedNodes.includes(nodeId);
  const nodeShops = state.shops.filter((sh) => sh.nodeId === nodeId);
  const rivalOwned = state.rival.owned.includes(nodeId);
  const franchised = !!state.franchisedNodes[nodeId];

  if (!owned) {
    const levelOk = state.level >= node.requiredLevel;
    const chainOk = !node.requiresNode || state.unlockedNodes.includes(node.requiresNode);
    const sfOk = !node.requiresAllSF || SF_NODES.every((n) => state.unlockedNodes.includes(n));
    const bestRating = Math.max(...state.shops.map((sh) => shopRating(sh)));
    const ratingOk = !node.requiredRating || bestRating >= node.requiredRating;
    const cost = rivalOwned ? Math.floor(node.unlockCost * RIVAL_CONTEST_MARKUP) : node.unlockCost;
    const cashOk = state.cash >= cost;
    const interest = state.rival.interest[nodeId] ?? 0;
    const researchActive = (state.rival.researchCooldownUntil[nodeId] ?? 0) > Date.now();
    const leaseDef = LEASES.find((l) => l.id === lease)!;
    return (
      <div className="city-panel">
        <h3>{node.emoji} {node.name} — Expansion</h3>
        <p>{node.blurb}</p>
        <ul className="req-list">
          <li>{cashOk ? '✓' : '✗'} Cost: {fmtMoney(cost)}{rivalOwned ? ' (rival markup +50%)' : ''}</li>
          {node.requiredLevel > 1 && <li>{levelOk ? '✓' : '✗'} Shop Level ≥ {node.requiredLevel}</li>}
          {node.requiredRating && <li>{ratingOk ? '✓' : '✗'} Any shop rating ≥ {node.requiredRating}★ (best: {bestRating.toFixed(1)}★)</li>}
          {node.requiresNode && <li>{chainOk ? '✓' : '✗'} {NODES.find((n) => n.id === node.requiresNode)!.name} unlocked first</li>}
          {node.requiresAllSF && <li>{sfOk ? '✓' : '✗'} All 4 SF neighborhoods unlocked</li>}
          <li>Rent: {fmtMoney(node.rentPerHour)}/hr × lease · Patience: {node.patienceWindowSeconds}s · Prices: {node.priceCeilingMultiplier}x</li>
        </ul>
        <div className="mix-row">
          <label>Lease:</label>
          {LEASES.map((l) => (
            <button key={l.id} className={`chip ${lease === l.id ? 'selected' : ''}`} onClick={() => setLease(l.id)} title={l.desc}>{l.name}</button>
          ))}
        </div>
        <p className="hint">{leaseDef.desc}</p>
        {!rivalOwned && interest > 0 && (
          <p className="hint">🏴 Pearl Palace interest: {Math.floor(interest)}% {researchActive && '(paused by your market research)'}</p>
        )}
        <div className="mix-row">
          <button className="btn primary" disabled={!levelOk || !chainOk || !sfOk || !ratingOk || !cashOk} onClick={() => unlockNode(nodeId, lease)}>
            Open shop in {node.name} — {fmtMoney(cost)}{lease === 'y30' ? ' 🏬 Flagship!' : ''}
          </button>
          {!rivalOwned && (
            <button className="btn small" disabled={state.cash < MARKET_RESEARCH_COST || researchActive} onClick={() => marketResearch(nodeId)}>
              🔎 Market research {fmtMoney(MARKET_RESEARCH_COST)}
            </button>
          )}
        </div>
      </div>
    );
  }

  const nextCost = nodeShopCost(nodeShops.length);
  const canExpand = !franchised && nodeShops.length < MAX_SHOPS_PER_NODE && state.shops.length < MAX_SHOPS_TOTAL;
  const siphon = rivalSiphonFor(state, nodeId);

  return (
    <div className="city-panel">
      <h3>{node.emoji} {node.name} {franchised && '🤝 (Franchised)'}</h3>
      <p>{node.blurb}</p>
      {siphon > 0 && <p className="hint">🏴 Pearl Palace is siphoning {Math.round(siphon * 100)}% of customers here. Keep rating ≥ 4.0★ to win the block back!</p>}
      <div className="card-list">
        {nodeShops.map((sh) => (
          <div key={sh.id} className="card">
            <div className="card-title">🏪 {sh.name} {sh.flagship && '🏬'} {sh.id === state.activeShopId && <span className="lvl">ACTIVE</span>}</div>
            <div className="card-desc">
              {stars(shopRating(sh))} · {LEASES.find((l) => l.id === sh.lease)!.name} · idle {fmtMoney(sh.id === state.activeShopId ? 0 : idleRatePerSecond(sh, state) * 3600)}/hr
            </div>
            {sh.id !== state.activeShopId && !franchised && (
              <button className="btn small" onClick={() => flyTo(sh.id)}>✈️ Fly here</button>
            )}
          </div>
        ))}
      </div>
      {canExpand && (
        <button className="btn" disabled={state.cash < nextCost} onClick={() => buyShopInNode(nodeId)}>
          Open another {node.name} location — {fmtMoney(nextCost)}
        </button>
      )}
    </div>
  );
}
