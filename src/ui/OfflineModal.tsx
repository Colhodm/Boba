import { useGame } from '../game/store';
import { fmtMoney } from './format';

export function OfflineModal() {
  const offlineEarnings = useGame((s) => s.offlineEarnings);
  const collectOffline = useGame((s) => s.collectOffline);
  if (offlineEarnings == null) return null;
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>💤 Welcome back!</h2>
        <p>Your staff kept the shops running while you were away.</p>
        <div className="offline-amount">{fmtMoney(offlineEarnings)} earned while away</div>
        <button className="btn primary big" onClick={collectOffline}>Collect!</button>
      </div>
    </div>
  );
}
