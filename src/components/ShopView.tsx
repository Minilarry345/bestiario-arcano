import React, { useState } from 'react';
import { RARITY_META, RARITY_ORDER } from '../data/cards.ts';
import { PACK_DEFINITIONS } from '../data/packs.ts';
import { PackDefinition, PlayerProfile } from '../types/game.ts';
import { Coins, Gem, PackageOpen, Info } from 'lucide-react';

interface Props {
  profile: PlayerProfile;
  onBuyPack: (pack: PackDefinition, currency: 'gold' | 'gems') => void;
}

export const ShopView: React.FC<Props> = ({ profile, onBuyPack }) => {
  const [expandedOddsId, setExpandedOddsId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-amber-400">
            Mercado Arcano · Sobres de Expansión
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100 text-balance">
            Tienda de Sobres de Monstruos
          </h1>
          <p className="text-sm text-slate-400">
            Consigue monstruos de las 9 rarezas desde Común hasta Secreto. Cada sobre abierto otorga +45 XP para tu Pase de Batalla.
          </p>
        </div>

        <div className="flex items-center gap-6 rounded-xl border border-white/10 bg-[#121826] px-5 py-3 shrink-0">
          <div>
            <p className="text-[11px] text-slate-400">Oro Disponible</p>
            <p className="font-mono-stats text-lg font-bold text-amber-400 flex items-center gap-1.5">
              <Coins className="w-4 h-4" aria-hidden="true" />
              {profile.gold}
            </p>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div>
            <p className="text-[11px] text-slate-400">Gemas</p>
            <p className="font-mono-stats text-lg font-bold text-sky-400 flex items-center gap-1.5">
              <Gem className="w-4 h-4" aria-hidden="true" />
              {profile.gems}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {PACK_DEFINITIONS.map((pack) => {
          const canBuyGold =
            pack.costGold !== undefined && profile.gold >= pack.costGold;
          const canBuyGems =
            pack.costGems !== undefined && profile.gems >= pack.costGems;
          const minMeta = RARITY_META[pack.guaranteedMinRarity];
          const showingOdds = expandedOddsId === pack.id;

          return (
            <article
              key={pack.id}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121826] overflow-hidden"
            >
              <div>
                {/* Top pack artwork strip */}
                <div className="relative h-48 bg-slate-950 overflow-hidden">
                  <img
                    src={pack.imageUrl}
                    alt={pack.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121826] via-[#121826]/30 to-transparent" />
                  <div
                    className="absolute inset-x-0 top-0 h-[3px]"
                    style={{ backgroundColor: pack.accentHex }}
                  />
                </div>

                <div className="p-5 space-y-3">
                  <div className="space-y-1">
                    <p className="text-xs font-medium" style={{ color: pack.accentHex }}>
                      Garantía: {minMeta.label}+ · {pack.cardsCount} Cartas
                    </p>
                    <h2 className="font-display text-lg font-bold text-slate-100">
                      {pack.name}
                    </h2>
                    <p className="text-xs text-slate-400">{pack.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOddsId(showingOdds ? null : pack.id)
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <Info className="w-3.5 h-3.5" aria-hidden="true" />
                    {showingOdds ? 'Ocultar probabilidades' : 'Ver probabilidades'}
                  </button>

                  {showingOdds && (
                    <div className="rounded-lg border border-white/10 bg-[#0B0F17] p-3 grid grid-cols-3 gap-x-2 gap-y-1 text-[11px]">
                      {RARITY_ORDER.map((rId) => (
                        <div key={rId} className="flex items-center justify-between gap-1">
                          <span className={RARITY_META[rId].textClass}>
                            {RARITY_META[rId].label}
                          </span>
                          <span className="font-mono-stats text-slate-300">
                            {pack.weights[rId]}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex flex-wrap items-center gap-2.5">
                {pack.costGold !== undefined && (
                  <button
                    type="button"
                    disabled={!canBuyGold}
                    onClick={() => onBuyPack(pack, 'gold')}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                  >
                    <PackageOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-mono-stats">{pack.costGold}</span> Oro
                  </button>
                )}

                {pack.costGems !== undefined && (
                  <button
                    type="button"
                    disabled={!canBuyGems}
                    onClick={() => onBuyPack(pack, 'gems')}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                  >
                    <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-mono-stats">{pack.costGems}</span> Gemas
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
