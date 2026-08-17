import { useGame, shopRating, cityOf } from '../game/store';
import { xpToNextLevel } from '../game/data';
import { fmtMoney, stars } from './format';

export function HUD() {
  const cash = useGame((s) => s.cash);
  const pearls = useGame((s) => s.pearls);
  const bp = useGame((s) => s.bp);
  const xp = useGame((s) => s.xp);
  const level = useGame((s) => s.level);
  const shops = useGame((s) => s.shops);
  const activeShopId = useGame((s) => s.activeShopId);
  const active = shops.find((sh) => sh.id === activeShopId)!;
  const need = xpToNextLevel(level);
  const rating = shopRating(active);
  const city = cityOf(active);

  return (
    <div className="hud">
      <div className="hud-row">
        <span className="hud-cash">💵 {fmtMoney(cash)}</span>
        <span title="Pearls (premium)">💎 {pearls}</span>
        {bp > 0 && <span title="Boba Points">🧋 {bp} BP</span>}
        <span className="hud-shop">{city.emoji} {city.name} · {active.name} <span className="hud-stars">{stars(rating)}</span></span>
      </div>
      <div className="hud-row">
        <span>Lv {level}</span>
        <div className="xp-bar" title={`${Math.floor(xp)} / ${need} XP`}>
          <div className="xp-fill" style={{ width: `${Math.min(100, (xp / need) * 100)}%` }} />
        </div>
      </div>
    </div>
  );
}
