import { useState } from 'react';
import { useGame, loanEligible, maxLoan, trailingValuation, franchiseIncomePerSecond } from '../game/store';
import {
  NODES, LOAN_TERMS, LOAN_MIN_RATING, LOAN_MIN_REVENUE,
  FRANCHISE_FEE, FRANCHISE_MIN_LEVEL, TRAINING_PACKAGE_COST, EQUITY_MIN_VALUATION,
} from '../game/data';
import type { NodeId } from '../game/types';
import { fmtMoney } from './format';

export function FinancePanel() {
  const state = useGame();
  const takeLoan = useGame((s) => s.takeLoan);
  const payoffLoan = useGame((s) => s.payoffLoan);
  const franchiseNode = useGame((s) => s.franchiseNode);
  const trainFranchise = useGame((s) => s.trainFranchise);
  const buyoutFranchise = useGame((s) => s.buyoutFranchise);
  const raiseRound = useGame((s) => s.raiseRound);
  const [amount, setAmount] = useState(10000);
  const [termIdx, setTermIdx] = useState(1);

  const eligible = loanEligible(state);
  const cap = maxLoan(state);
  const valuation = trailingValuation(state);
  const franchisable = state.unlockedNodes.filter((n) => !state.franchisedNodes[n]);
  const canFranchise = state.level >= FRANCHISE_MIN_LEVEL && Object.keys(state.franchisedNodes).length + 1 < state.unlockedNodes.length + 1;

  return (
    <div className="panel">
      <h2>🏦 Bank — Business Loans</h2>
      <p className="hint">
        Credit line: {eligible ? fmtMoney(cap) : `requires ${fmtMoney(LOAN_MIN_REVENUE)} trailing revenue + ${LOAN_MIN_RATING}★ rating`}.
        Payments hit every 6 game hours. Miss one: -0.3★ and rate steps up. Miss two: the bank seizes equipment.
      </p>
      <div className="mix-row">
        <label>Amount:</label>
        {[5000, 10000, 25000, 50000, 100000].map((v) => (
          <button key={v} className={`chip ${amount === v ? 'selected' : ''}`} onClick={() => setAmount(v)}>{fmtMoney(v)}</button>
        ))}
      </div>
      <div className="mix-row">
        <label>Term:</label>
        {LOAN_TERMS.map((t, i) => (
          <button key={t.months} className={`chip ${termIdx === i ? 'selected' : ''}`} onClick={() => setTermIdx(i)}>{t.name}</button>
        ))}
      </div>
      <button className="btn primary" disabled={!eligible || amount > cap} onClick={() => takeLoan(amount, termIdx)}>
        Borrow {fmtMoney(Math.min(amount, cap))}
      </button>
      {state.loans.length > 0 && (
        <div className="card-list" style={{ marginTop: 12 }}>
          {state.loans.map((l) => (
            <div key={l.id} className="card">
              <div className="card-title">🏦 Loan #{l.id} — {fmtMoney(l.remaining)} left</div>
              <div className="card-desc">
                {(l.apr * 100).toFixed(1)}% APR · {fmtMoney(l.paymentPerCycle)} / cycle · next in {Math.max(0, (l.nextPaymentAt - Date.now()) / 1000).toFixed(0)}s
                {l.missedConsecutive > 0 && ' · ⚠️ MISSED PAYMENT'}
              </div>
              <button className="btn small" disabled={state.cash < l.remaining * 1.02} onClick={() => payoffLoan(l.id)}>
                Pay off early {fmtMoney(l.remaining * 1.02)} (2% fee)
              </button>
            </div>
          ))}
        </div>
      )}

      <h2>🤝 Franchising Your Nodes</h2>
      <p className="hint">
        Hand a neighborhood to a franchisee (Lv {FRANCHISE_MIN_LEVEL}+): instant {fmtMoney(FRANCHISE_FEE)} fee + 8% royalties forever,
        but they run at 65% efficiency and you can't play there anymore. You must keep at least one node for yourself.
      </p>
      <div className="card-list">
        {franchisable.map((nid) => {
          const node = NODES.find((n) => n.id === nid)!;
          const onlyPlayable = franchisable.length <= 1;
          return (
            <div key={nid} className="card">
              <div className="card-title">{node.emoji} {node.name}</div>
              <button
                className="btn small"
                disabled={!canFranchise || onlyPlayable}
                onClick={() => { if (confirm(`Franchise ${node.name}? You can't play there anymore.`)) franchiseNode(nid); }}
              >
                {onlyPlayable ? 'Your last playable node' : `Franchise for ${fmtMoney(FRANCHISE_FEE)} + royalties`}
              </button>
            </div>
          );
        })}
        {(Object.entries(state.franchisedNodes) as [NodeId, typeof state.franchisedNodes[string]][]).map(([nid, fr]) => {
          const node = NODES.find((n) => n.id === nid)!;
          const buyout = Math.max(FRANCHISE_FEE, fr.trailingRevenue * 20);
          return (
            <div key={nid} className="card">
              <div className="card-title">{node.emoji} {node.name} <span className="lvl">FRANCHISED</span></div>
              <div className="card-desc">
                Efficiency {(fr.efficiency * 100).toFixed(0)}% · royalties {fmtMoney(franchiseIncomePerSecond(state, nid) * 3600)}/hr
              </div>
              <button className="btn small" disabled={state.cash < TRAINING_PACKAGE_COST || fr.efficiency >= 0.95} onClick={() => trainFranchise(nid)}>
                🎓 Training package {fmtMoney(TRAINING_PACKAGE_COST)}
              </button>
              <button className="btn small" disabled={state.cash < buyout} onClick={() => buyoutFranchise(nid)}>
                Buy back {fmtMoney(buyout)}
              </button>
            </div>
          );
        })}
      </div>

      <h2>💼 Equity & The Board</h2>
      <p className="hint">
        Founder ownership: <b>{state.equity.founderPct.toFixed(0)}%</b> · Valuation: {fmtMoney(valuation)} (8x trailing revenue).
        Sell equity for a huge cash infusion — but below 50% the board can oust you if growth stalls.
      </p>
      <div className="mix-row">
        {[10, 20, 30].map((pct) => (
          <button
            key={pct}
            className="btn small"
            disabled={valuation < EQUITY_MIN_VALUATION || state.equity.founderPct <= 0 || state.equity.ousted}
            onClick={() => { if (confirm(`Sell ${pct}% of the company for ${fmtMoney(valuation * pct / 100)}?`)) raiseRound(pct); }}
          >
            Raise: sell {pct}% for {fmtMoney(valuation * pct / 100)}
          </button>
        ))}
      </div>
      {valuation < EQUITY_MIN_VALUATION && <div className="hint">VCs want to see a {fmtMoney(EQUITY_MIN_VALUATION)} valuation first.</div>}
      {state.equity.founderPct < 50 && !state.equity.ousted && <div className="hint">⚠️ The board has control. Keep trailing revenue high or risk being ousted!</div>}
    </div>
  );
}

export function OusterModal() {
  const equity = useGame((s) => s.equity);
  const acceptOuster = useGame((s) => s.acceptOuster);
  if (!equity.ousted) return null;
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>🪑 The Board Has Voted You Out</h2>
        <p>
          Growth stalled and you no longer control the company. Your remaining {equity.founderPct.toFixed(0)}% stake
          cashes out for <b>{fmtMoney(equity.cashedOut)}</b>.
        </p>
        <p className="hint">Take the money and start a new boba venture (New Game+ — level, BP and perks carry over).</p>
        <button className="btn primary big" onClick={acceptOuster}>Cash out {fmtMoney(equity.cashedOut)} & start over</button>
      </div>
    </div>
  );
}
