import React, { useState } from 'react';
import { RARITY_META } from '../data/cards.ts';
import { MonsterCard } from '../types/game.ts';
import { soundFX } from '../utils/sound.ts';
import { MonsterCardView } from './MonsterCardView.tsx';
import { Sparkles, X } from 'lucide-react';

interface Props {
  packName: string;
  cards: MonsterCard[];
  bonusGoldFromDuplicates: number;
  onClose: () => void;
}

export const PackOpeningModal: React.FC<Props> = ({
  packName,
  cards,
  bonusGoldFromDuplicates,
  onClose,
}) => {
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);

  const allRevealed = revealedIndices.length === cards.length;

  const revealIndex = (idx: number, card: MonsterCard) => {
    if (revealedIndices.includes(idx)) return;
    const rarity = RARITY_META[card.rarity];
    soundFX.playRarePull(rarity.order);
    setRevealedIndices((prev) => [...prev, idx]);
  };

  const revealAll = () => {
    const highestOrder = cards.reduce(
      (max, c) => Math.max(max, RARITY_META[c.rarity].order),
      1
    );
    soundFX.playRarePull(highestOrder);
    setRevealedIndices(cards.map((_, idx) => idx));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl border border-amber-400/35 bg-[#121826] p-6 sm:p-8 space-y-6 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-400">
              Apertura de Sobre · {cards.length} cartas obtenidas
            </p>
            <h2 className="font-display text-2xl font-bold text-slate-100 mt-1">
              {packName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar apertura"
            className="rounded-lg border border-white/10 p-2 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          {cards.map((card, idx) => {
            const isRevealed = revealedIndices.includes(idx);
            const rarity = RARITY_META[card.rarity];

            if (!isRevealed) {
              return (
                <button
                  key={`${card.id}_${idx}`}
                  type="button"
                  onClick={() => revealIndex(idx, card)}
                  className="group aspect-[3/4.3] rounded-xl border border-amber-400/40 bg-gradient-to-b from-[#1A2438] to-[#0B0F17] flex flex-col items-center justify-center gap-3 p-4 hover:-translate-y-1 transition-transform cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full border border-amber-400/50 bg-amber-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Sparkles className="w-5 h-5 text-amber-400" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-semibold text-amber-200">
                    Toca para revelar
                  </span>
                </button>
              );
            }

            return (
              <div key={`${card.id}_${idx}`} className="animate-card-enter">
                <MonsterCardView card={card} />
                <p className={`mt-1.5 text-center text-[11px] font-medium ${rarity.textClass}`}>
                  {rarity.label}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
          <div className="text-xs text-slate-300">
            {bonusGoldFromDuplicates > 0 ? (
              <span>
                Cartas repetidas convertidas en{' '}
                <strong className="font-mono-stats text-amber-300">
                  +{bonusGoldFromDuplicates} Oro
                </strong>{' '}
                extra y añadidas a tu colección.
              </span>
            ) : (
              <span>Todas las cartas se añadieron a tu colección y +45 XP al Pase.</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {!allRevealed && (
              <button
                type="button"
                onClick={revealAll}
                className="rounded-lg border border-white/15 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Revelar Todas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              Guardar y Continuar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
