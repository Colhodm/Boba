import { useEffect, useState } from 'react';
import { useGame } from './game/store';
import { HUD } from './ui/HUD';
import { ShopView } from './ui/ShopView';
import { UpgradesPanel } from './ui/UpgradesPanel';
import { SuppliesPanel } from './ui/SuppliesPanel';
import { MapPanel } from './ui/MapPanel';
import { FranchisePanel } from './ui/FranchisePanel';
import { OfflineModal } from './ui/OfflineModal';

export type Tab = 'shop' | 'upgrades' | 'supplies' | 'map' | 'franchise';

export default function App() {
  const tick = useGame((s) => s.tick);
  const save = useGame((s) => s.save);
  const level = useGame((s) => s.level);
  const prestigeCount = useGame((s) => s.prestigeCount);
  const bp = useGame((s) => s.bp);
  const [tab, setTab] = useState<Tab>('shop');

  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      tick(dt);
    }, 100);
    return () => clearInterval(id);
  }, [tick]);

  useEffect(() => {
    const id = setInterval(save, 5000);
    const onHide = () => save();
    window.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onHide);
    return () => {
      clearInterval(id);
      window.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('beforeunload', onHide);
    };
  }, [save]);

  const mapUnlocked = level >= 15 || useGame.getState().unlockedCities.length > 1;
  const franchiseUnlocked = prestigeCount > 0 || bp > 0 || level >= 35;

  return (
    <div className="app">
      <HUD />
      <div className="tab-bar">
        <button className={tab === 'shop' ? 'tab active' : 'tab'} onClick={() => setTab('shop')}>🧋 Shop</button>
        <button className={tab === 'upgrades' ? 'tab active' : 'tab'} onClick={() => setTab('upgrades')}>⬆️ Upgrades</button>
        <button className={tab === 'supplies' ? 'tab active' : 'tab'} onClick={() => setTab('supplies')}>📦 Supplies</button>
        <button className={tab === 'map' ? 'tab active' : 'tab'} onClick={() => setTab('map')} disabled={!mapUnlocked} title={mapUnlocked ? '' : 'Unlocks at level 15'}>
          🗺️ Map{!mapUnlocked && ' 🔒'}
        </button>
        <button className={tab === 'franchise' ? 'tab active' : 'tab'} onClick={() => setTab('franchise')} disabled={!franchiseUnlocked} title={franchiseUnlocked ? '' : 'Unlocks near prestige (level 35+)'}>
          🏆 Franchise{!franchiseUnlocked && ' 🔒'}
        </button>
      </div>
      <div className="tab-content">
        {tab === 'shop' && <ShopView />}
        {tab === 'upgrades' && <UpgradesPanel />}
        {tab === 'supplies' && <SuppliesPanel />}
        {tab === 'map' && <MapPanel />}
        {tab === 'franchise' && <FranchisePanel />}
      </div>
      <OfflineModal />
    </div>
  );
}
