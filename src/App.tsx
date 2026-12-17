import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BATTLE_PASS_LEVELS,
  DAILY_MISSIONS,
  GOLD_PASS_COST_GEMS,
  getBattlePassProgress,
} from './data/battlePass.ts';
import { RARITY_META } from './data/cards.ts';
import { DAILY_PACK_DEFINITION, PACK_DEFINITIONS, rollPackCards } from './data/packs.ts';
import { useMultiplayer } from './hooks/useMultiplayer.ts';
import { usePWAInstall } from './hooks/usePWAInstall.ts';
import { MonsterCard, PackDefinition, PlayerProfile } from './types/game.ts';
import { soundFX } from './utils/sound.ts';
import { loadProfile, saveProfile } from './utils/storage.ts';
import { ArenaView } from './components/ArenaView.tsx';
import { BattlePassView } from './components/BattlePassView.tsx';
import { CollectionView } from './components/CollectionView.tsx';
import { DailyPackView } from './components/DailyPackView.tsx';
import { InstallExportModal } from './components/InstallExportModal.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PackOpeningModal } from './components/PackOpeningModal.tsx';
import { ShopView } from './components/ShopView.tsx';
import { Coins, Download, Gem, Volume2, VolumeX } from 'lucide-react';

type ActiveTab = 'arena' | 'coleccion' | 'tienda' | 'diario' | 'pase';

interface OpenedPackState {
  packName: string;
  cards: MonsterCard[];
  bonusGold: number;
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [activeTab, setActiveTab] = useState<ActiveTab>('arena');
  const [openedPack, setOpenedPack] = useState<OpenedPackState | null>(null);
  const [muted, setMuted] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const multiplayer = useMultiplayer(profile.name, profile.deck);
  const pwa = usePWAInstall();

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const battlePassProgress = useMemo(
    () => getBattlePassProgress(profile.xp),
    [profile.xp]
  );

  const toggleMute = () => {
    const next = !muted;
    soundFX.muted = next;
    setMuted(next);
  };

  const applyOpenedCardsToProfile = useCallback(
    (
      prev: PlayerProfile,
      cards: MonsterCard[],
      extraGold = 0,
      goldCost = 0,
      gemsCost = 0,
      isDaily = false
    ): { nextProfile: PlayerProfile; duplicateBonusGold: number } => {
      const nextCollection = { ...prev.collection };
      let duplicateBonusGold = 0;

      for (const card of cards) {
        const currentCount = nextCollection[card.id] || 0;
        if (currentCount > 0) {
          duplicateBonusGold += RARITY_META[card.rarity].duplicateGold;
        }
        nextCollection[card.id] = currentCount + 1;
      }

      const nextStreak = isDaily ? prev.dailyStreak + 1 : prev.dailyStreak;
      const nextMissionProgress = {
        ...prev.missionProgress,
        open_packs: (prev.missionProgress.open_packs || 0) + 1,
      };

      const nextProfile: PlayerProfile = {
        ...prev,
        gold: prev.gold - goldCost + extraGold + duplicateBonusGold,
        gems: prev.gems - gemsCost,
        xp: prev.xp + 45,
        collection: nextCollection,
        lastDailyPackAt: isDaily ? Date.now() : prev.lastDailyPackAt,
        dailyStreak: nextStreak,
        missionProgress: nextMissionProgress,
      };

      return { nextProfile, duplicateBonusGold };
    },
    []
  );

  const handleBuyPack = (pack: PackDefinition, currency: 'gold' | 'gems') => {
    const goldCost = currency === 'gold' ? pack.costGold || 0 : 0;
    const gemsCost = currency === 'gems' ? pack.costGems || 0 : 0;
    if (profile.gold < goldCost || profile.gems < gemsCost) return;

    soundFX.playPackOpen();
    const cards = rollPackCards(pack);
    setProfile((prev) => {
      const { nextProfile, duplicateBonusGold } = applyOpenedCardsToProfile(
        prev,
        cards,
        0,
        goldCost,
        gemsCost,
        false
      );
      setOpenedPack({
        packName: pack.name,
        cards,
        bonusGold: duplicateBonusGold,
      });
      return nextProfile;
    });
  };

  const handleClaimDailyPack = () => {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    if (profile.lastDailyPackAt && now - profile.lastDailyPackAt < oneDay) return;

    soundFX.playPackOpen();
    const cards = rollPackCards(DAILY_PACK_DEFINITION, profile.dailyStreak);
    setProfile((prev) => {
      const { nextProfile, duplicateBonusGold } = applyOpenedCardsToProfile(
        prev,
        cards,
        60,
        0,
        0,
        true
      );
      setOpenedPack({
        packName: DAILY_PACK_DEFINITION.name,
        cards,
        bonusGold: duplicateBonusGold,
      });
      return nextProfile;
    });
  };

  const grantBattlePassReward = (
    prev: PlayerProfile,
    level: number,
    track: 'free' | 'gold'
  ): { next: PlayerProfile; packToOpen: PackDefinition | null } => {
    const levelDef = BATTLE_PASS_LEVELS[level - 1];
    if (!levelDef) return { next: prev, packToOpen: null };

    const reward = track === 'free' ? levelDef.freeReward : levelDef.goldReward;
    const nextCollection = { ...prev.collection };
    let nextGold = prev.gold;
    let nextGems = prev.gems;
    let packToOpen: PackDefinition | null = null;

    if (reward.type === 'gold' && reward.amount) {
      nextGold += reward.amount;
    } else if (reward.type === 'gems' && reward.amount) {
      nextGems += reward.amount;
    } else if (reward.type === 'card' && reward.cardId) {
      nextCollection[reward.cardId] = (nextCollection[reward.cardId] || 0) + 1;
    } else if (reward.type === 'pack' && reward.packId) {
      packToOpen = PACK_DEFINITIONS.find((p) => p.id === reward.packId) || PACK_DEFINITIONS[0];
    }

    const claimedFreeLevels =
      track === 'free'
        ? [...prev.claimedFreeLevels, level]
        : prev.claimedFreeLevels;
    const claimedGoldLevels =
      track === 'gold'
        ? [...prev.claimedGoldLevels, level]
        : prev.claimedGoldLevels;

    return {
      next: {
        ...prev,
        gold: nextGold,
        gems: nextGems,
        collection: nextCollection,
        claimedFreeLevels,
        claimedGoldLevels,
      },
      packToOpen,
    };
  };

  const handleClaimReward = (level: number, track: 'free' | 'gold') => {
    if (battlePassProgress.level < level) return;
    if (track === 'free' && profile.claimedFreeLevels.includes(level)) return;
    if (track === 'gold' && (!profile.hasGoldPass || profile.claimedGoldLevels.includes(level))) return;

    const { next, packToOpen } = grantBattlePassReward(profile, level, track);
    if (packToOpen) {
      soundFX.playPackOpen();
      const cards = rollPackCards(packToOpen);
      const { nextProfile, duplicateBonusGold } = applyOpenedCardsToProfile(next, cards);
      setProfile(nextProfile);
      setOpenedPack({
        packName: `${packToOpen.name} (Pase Nv.${level})`,
        cards,
        bonusGold: duplicateBonusGold,
      });
    } else {
      soundFX.playRarePull(5);
      setProfile(next);
    }
  };

  const handleClaimAllRewards = () => {
    let working = { ...profile };
    const extraCards: MonsterCard[] = [];
    let extraDupGold = 0;

    for (let lvl = 1; lvl <= battlePassProgress.level; lvl++) {
      if (!working.claimedFreeLevels.includes(lvl)) {
        const res = grantBattlePassReward(working, lvl, 'free');
        working = res.next;
        if (res.packToOpen) {
          const cards = rollPackCards(res.packToOpen);
          const applied = applyOpenedCardsToProfile(working, cards);
          working = applied.nextProfile;
          extraCards.push(...cards);
          extraDupGold += applied.duplicateBonusGold;
        }
      }
      if (working.hasGoldPass && !working.claimedGoldLevels.includes(lvl)) {
        const res = grantBattlePassReward(working, lvl, 'gold');
        working = res.next;
        if (res.packToOpen) {
          const cards = rollPackCards(res.packToOpen);
          const applied = applyOpenedCardsToProfile(working, cards);
          working = applied.nextProfile;
          extraCards.push(...cards);
          extraDupGold += applied.duplicateBonusGold;
        }
      }
    }

    setProfile(working);
    if (extraCards.length > 0) {
      soundFX.playPackOpen();
      setOpenedPack({
        packName: 'Sobres del Pase de Batalla',
        cards: extraCards,
        bonusGold: extraDupGold,
      });
    } else {
      soundFX.playRarePull(6);
    }
  };

  const handleUnlockGoldPass = () => {
    if (profile.hasGoldPass || profile.gems < GOLD_PASS_COST_GEMS) return;
    soundFX.playRarePull(8);
    setProfile((prev) => ({
      ...prev,
      gems: prev.gems - GOLD_PASS_COST_GEMS,
      hasGoldPass: true,
    }));
  };

  const handleClaimMission = (missionId: string) => {
    const mission = DAILY_MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    if (profile.claimedMissions.includes(missionId)) return;
    if ((profile.missionProgress[missionId] || 0) < mission.target) return;

    soundFX.playRarePull(5);
    setProfile((prev) => ({
      ...prev,
      xp: prev.xp + mission.rewardXp,
      gold: prev.gold + mission.rewardGold,
      claimedMissions: [...prev.claimedMissions, missionId],
    }));
  };

  const handleMatchFinished = useCallback(
    (result: { won: boolean; draw: boolean; isOnline: boolean; clashesWon: number }) => {
      const goldGain = result.won ? (result.isOnline ? 220 : 140) : 65;
      const xpGain = result.won ? (result.isOnline ? 260 : 180) : 95;

      setProfile((prev) => ({
        ...prev,
        gold: prev.gold + goldGain,
        xp: prev.xp + xpGain,
        wins: prev.wins + (result.won ? 1 : 0),
        losses: prev.losses + (!result.won && !result.draw ? 1 : 0),
        draws: prev.draws + (result.draw ? 1 : 0),
        missionProgress: {
          ...prev.missionProgress,
          play_matches: (prev.missionProgress.play_matches || 0) + 1,
          win_clashes: (prev.missionProgress.win_clashes || 0) + result.clashesWon,
        },
      }));
    },
    []
  );

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'arena', label: 'Arena' },
    { id: 'coleccion', label: 'Colección' },
    { id: 'tienda', label: 'Tienda' },
    { id: 'diario', label: 'Sobre Diario' },
    { id: 'pase', label: 'Pase 150' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      {/* Top Bar Contract: [Brand title] — [4-5 nav links] — [1 primary action] */}
      <header className="border-b border-white/10 bg-[#0B0F17]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('arena')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 hover:text-amber-300 transition-colors"
          >
            Bestiario Arcano
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-amber-400 text-slate-100'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('arena')}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              Buscar Partida
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <nav className="flex md:hidden items-center gap-4 px-4 pb-3 overflow-x-auto text-xs font-medium border-t border-white/5 pt-2">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 border-b-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-amber-400 text-slate-100'
                    : 'border-transparent text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Secondary Player Resource & Utility Strip */}
      <div className="border-b border-white/5 bg-[#101624]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-5 text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-mono-stats font-semibold text-amber-300">
              <Coins className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              {profile.gold} Oro
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono-stats font-semibold text-sky-300">
              <Gem className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              {profile.gems} Gemas
            </span>
            <span className="text-slate-400">
              Pase Nivel{' '}
              <strong className="font-mono-stats text-slate-100">
                {battlePassProgress.level}/150
              </strong>
            </span>
            <span className="hidden sm:inline text-slate-400 font-mono-stats">
              {profile.wins}V · {profile.losses}D
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {muted ? 'Silenciado' : 'Sonido'}
            </button>

            {pwa.isInstallable && !pwa.isInstalled && (
              <button
                type="button"
                onClick={pwa.install}
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Instalar PWA
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowInstallModal(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#182032] px-2.5 py-1 text-slate-200 hover:border-amber-400/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              Instalar App / APK · EXE
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'arena' && (
          <ArenaView
            profile={profile}
            multiplayer={multiplayer}
            onChangeName={(name) =>
              setProfile((prev) => ({ ...prev, name }))
            }
            onMatchFinished={handleMatchFinished}
            onGoToCollection={() => setActiveTab('coleccion')}
          />
        )}

        {activeTab === 'coleccion' && (
          <CollectionView
            profile={profile}
            onUpdateDeck={(deck) =>
              setProfile((prev) => ({ ...prev, deck }))
            }
          />
        )}

        {activeTab === 'tienda' && (
          <ShopView profile={profile} onBuyPack={handleBuyPack} />
        )}

        {activeTab === 'diario' && (
          <DailyPackView
            profile={profile}
            onClaimDailyPack={handleClaimDailyPack}
          />
        )}

        {activeTab === 'pase' && (
          <BattlePassView
            profile={profile}
            onUnlockGoldPass={handleUnlockGoldPass}
            onClaimReward={handleClaimReward}
            onClaimAllRewards={handleClaimAllRewards}
            onClaimMission={handleClaimMission}
          />
        )}
      </main>

      {/* Modals */}
      {openedPack && (
        <PackOpeningModal
          packName={openedPack.packName}
          cards={openedPack.cards}
          bonusGoldFromDuplicates={openedPack.bonusGold}
          onClose={() => setOpenedPack(null)}
        />
      )}

      {showInstallModal && (
        <InstallExportModal
          isInstallable={pwa.isInstallable}
          isInstalled={pwa.isInstalled}
          isIOS={pwa.isIOS}
          onInstallPWA={pwa.install}
          onClose={() => setShowInstallModal(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
