import React, { useMemo, useState } from 'react';
import {
  BATTLE_PASS_LEVELS,
  DAILY_MISSIONS,
  GOLD_PASS_COST_GEMS,
  MAX_BATTLE_PASS_LEVEL,
  getBattlePassProgress,
} from '../data/battlePass.ts';
import { CARD_BY_ID, RARITY_META } from '../data/cards.ts';
import { BattlePassReward, PlayerProfile } from '../types/game.ts';
import { Check, Crown, Gem, Lock, Sparkles } from 'lucide-react';

interface Props {
  profile: PlayerProfile;
  onUnlockGoldPass: () => void;
  onClaimReward: (level: number, track: 'free' | 'gold') => void;
  onClaimAllRewards: () => void;
  onClaimMission: (missionId: string) => void;
}

const RANGES = [
  { label: 'Niv. 1–30', start: 1, end: 30 },
  { label: 'Niv. 31–60', start: 31, end: 60 },
  { label: 'Niv. 61–90', start: 61, end: 90 },
  { label: 'Niv. 91–120', start: 91, end: 120 },
  { label: 'Niv. 121–150', start: 121, end: 150 },
];

export const BattlePassView: React.FC<Props> = ({
  profile,
  onUnlockGoldPass,
  onClaimReward,
  onClaimAllRewards,
  onClaimMission,
}) => {
  const progress = useMemo(() => getBattlePassProgress(profile.xp), [profile.xp]);
  const initialRange = Math.min(
    RANGES.length - 1,
    Math.floor(Math.max(0, progress.level - 1) / 30)
  );
  const [rangeIndex, setRangeIndex] = useState(initialRange);

  const visibleLevels = useMemo(() => {
    const r = RANGES[rangeIndex];
    return BATTLE_PASS_LEVELS.filter(
      (item) => item.level >= r.start && item.level <= r.end
    );
  }, [rangeIndex]);

  const claimableCount = useMemo(() => {
    let count = 0;
    for (let lvl = 1; lvl <= progress.level; lvl++) {
      if (!profile.claimedFreeLevels.includes(lvl)) count++;
      if (profile.hasGoldPass && !profile.claimedGoldLevels.includes(lvl)) count++;
    }
    return count;
  }, [progress.level, profile.claimedFreeLevels, profile.claimedGoldLevels, profile.hasGoldPass]);

  const xpPercent = Math.min(
    100,
    Math.round((progress.currentLevelXp / progress.nextLevelXp) * 100)
  );

  const renderRewardBox = (
    reward: BattlePassReward['freeReward'],
    level: number,
    track: 'free' | 'gold'
  ) => {
    const unlocked = progress.level >= level && (track === 'free' || profile.hasGoldPass);
    const claimed =
      track === 'free'
        ? profile.claimedFreeLevels.includes(level)
        : profile.claimedGoldLevels.includes(level);
    const card = reward.cardId ? CARD_BY_ID[reward.cardId] : null;
    const cardRarity = card ? RARITY_META[card.rarity] : null;

    return (
      <div
        className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
          claimed
            ? 'border-emerald-500/30 bg-emerald-950/20'
            : unlocked
              ? 'border-amber-400/55 bg-amber-500/10'
              : 'border-white/10 bg-[#0B0F17]/75 opacity-75'
        }`}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-400">
            {track === 'free' ? 'Ruta Gratuita' : 'Pase Dorado'}
          </p>
          <p
            className={`text-xs font-semibold truncate ${
              cardRarity ? cardRarity.textClass : 'text-slate-100'
            }`}
          >
            {reward.label}
          </p>
        </div>

        {claimed ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 shrink-0">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            Reclamado
          </span>
        ) : unlocked ? (
          <button
            type="button"
            onClick={() => onClaimReward(level, track)}
            className="rounded-md bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400 transition-colors shrink-0"
          >
            Reclamar
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 shrink-0">
            <Lock className="w-3 h-3" aria-hidden="true" />
            Bloqueado
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header Progress Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#121826] p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-amber-400">
                Temporada 1 · {MAX_BATTLE_PASS_LEVEL} Niveles de Recompensas
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100 mt-1">
                Pase de Batalla (150 Niveles)
              </h1>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-400">Nivel Actual</p>
              <p className="font-mono-stats text-3xl font-bold text-amber-400">
                {progress.level}
                <span className="text-sm text-slate-500"> / 150</span>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Progreso al Nivel {Math.min(150, progress.level + 1)}</span>
              <span className="font-mono-stats">
                {progress.currentLevelXp} / {progress.nextLevelXp} XP
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden border border-white/10">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {claimableCount > 0 && (
              <button
                type="button"
                onClick={onClaimAllRewards}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Reclamar Todo ({claimableCount})
              </button>
            )}

            {!profile.hasGoldPass ? (
              <button
                type="button"
                disabled={profile.gems < GOLD_PASS_COST_GEMS}
                onClick={onUnlockGoldPass}
                className="inline-flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                Activar Pase Dorado (<span className="font-mono-stats">{GOLD_PASS_COST_GEMS}</span>{' '}
                <Gem className="w-3 h-3 inline" aria-hidden="true" />)
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Crown className="w-4 h-4 text-amber-400" aria-hidden="true" />
                Pase Dorado Activo
              </span>
            )}
          </div>
        </div>

        {/* Daily Missions Panel */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121826] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-100">
            Misiones Diarias de XP
          </h2>
          <div className="space-y-3">
            {DAILY_MISSIONS.map((m) => {
              const current = Math.min(m.target, profile.missionProgress[m.id] || 0);
              const done = current >= m.target;
              const claimed = profile.claimedMissions.includes(m.id);

              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B0F17] p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100 truncate">
                      {m.title}
                    </p>
                    <p className="font-mono-stats text-[11px] text-slate-400 mt-0.5">
                      {current}/{m.target} · +{m.rewardXp} XP · +{m.rewardGold} Oro
                    </p>
                  </div>
                  {claimed ? (
                    <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                      Completada
                    </span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(m.id)}
                      className="rounded-md bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-400 shrink-0"
                    >
                      Cobrar
                    </button>
                  ) : (
                    <span className="font-mono-stats text-[11px] text-slate-500 shrink-0">
                      En curso
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Level Range Tabs (All 150 Levels) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {RANGES.map((r, idx) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setRangeIndex(idx)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                rangeIndex === idx
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-[#121826] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-400">
          Recompensas exclusivas en niveles 25, 50, 75, 100, 125 y 150 (Secreto)
        </span>
      </div>

      {/* Levels List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleLevels.map((lvl) => {
          const isMilestone = lvl.level % 25 === 0 || lvl.level === 150;
          const isCurrent = lvl.level === progress.level + 1;

          return (
            <div
              key={lvl.level}
              className={`rounded-xl border p-4 space-y-3 ${
                isMilestone
                  ? 'border-amber-400/50 bg-[#161E31]'
                  : isCurrent
                    ? 'border-sky-400/45 bg-[#121826]'
                    : 'border-white/10 bg-[#121826]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-stats text-sm font-bold text-slate-100">
                  Nivel {lvl.level}
                </span>
                <span className="text-[11px] text-slate-400 font-mono-stats">
                  {lvl.xpRequired} XP
                </span>
              </div>

              <div className="space-y-2">
                {renderRewardBox(lvl.freeReward, lvl.level, 'free')}
                {renderRewardBox(lvl.goldReward, lvl.level, 'gold')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
