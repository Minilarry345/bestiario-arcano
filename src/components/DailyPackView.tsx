import React, { useEffect, useState } from 'react';
import { DAILY_PACK_DEFINITION } from '../data/packs.ts';
import { PlayerProfile } from '../types/game.ts';
import { Clock, Flame, Gift, Sparkles } from 'lucide-react';

interface Props {
  profile: PlayerProfile;
  onClaimDailyPack: () => void;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export const DailyPackView: React.FC<Props> = ({ profile, onClaimDailyPack }) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = profile.lastDailyPackAt ? now - profile.lastDailyPackAt : ONE_DAY_MS;
  const remainingMs = Math.max(0, ONE_DAY_MS - elapsed);
  const canClaim = remainingMs === 0;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch rounded-2xl border border-amber-400/30 bg-[#121826] overflow-hidden">
        <div className="md:col-span-5 relative min-h-[280px] bg-slate-950">
          <img
            src={DAILY_PACK_DEFINITION.imageUrl}
            alt="Sobre Diario Real"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121826] via-transparent to-transparent md:bg-gradient-to-r" />
        </div>

        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-amber-400">
                Recompensa Cada 24 Horas
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-300">
                <Flame className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                Racha: <span className="font-mono-stats font-bold">{profile.dailyStreak}</span> días
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100 text-balance">
              Sobre Diario Real
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Reclama 4 cartas de monstruo gratis cada día con mínimo Raro garantizado. Cada día consecutivo de racha aumenta la probabilidad de obtener cartas Legendarias, Míticas, Celestiales, Divinas y Secretas.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-white/10 bg-[#0B0F17] p-4 text-center">
            <div>
              <p className="text-[11px] text-slate-400">Cartas</p>
              <p className="font-mono-stats text-base font-bold text-slate-100">4</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Mínimo</p>
              <p className="text-base font-bold text-sky-300">Raro+</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Bono Racha</p>
              <p className="font-mono-stats text-base font-bold text-amber-400">
                +{Math.min(profile.dailyStreak * 8, 80)}%
              </p>
            </div>
          </div>

          <div className="pt-2">
            {canClaim ? (
              <button
                type="button"
                onClick={onClaimDailyPack}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Gift className="w-4 h-4" aria-hidden="true" />
                Abrir Sobre Diario Gratis
              </button>
            ) : (
              <div className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-[#0B0F17] px-5 py-3">
                <Clock className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <div>
                  <p className="text-xs text-slate-400">Próximo sobre disponible en</p>
                  <p className="font-mono-stats text-lg font-bold text-slate-100">
                    {formatRemaining(remainingMs)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            Además obtienes +60 Oro y +45 XP en tu Pase de Batalla al abrirlo.
          </p>
        </div>
      </div>
    </div>
  );
};
