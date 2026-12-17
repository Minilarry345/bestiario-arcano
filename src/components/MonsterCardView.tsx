import React, { useState } from 'react';
import { RARITY_META } from '../data/cards.ts';
import { MonsterCard } from '../types/game.ts';
import { MonsterArtSvg } from './MonsterArtSvg.tsx';
import { Shield, Sword, Sparkles } from 'lucide-react';

interface Props {
  card: MonsterCard;
  compact?: boolean;
  selectable?: boolean;
  selected?: boolean;
  disabled?: boolean;
  ownedCount?: number;
  inDeckCount?: number;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export const MonsterCardView: React.FC<Props> = ({
  card,
  compact = false,
  selectable = false,
  selected = false,
  disabled = false,
  ownedCount,
  inDeckCount,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const rarity = RARITY_META[card.rarity];

  const interactiveClasses = selectable
    ? 'cursor-pointer hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-amber-400'
    : '';

  const selectedClasses = selected
    ? 'ring-2 ring-amber-400 -translate-y-2'
    : '';

  const disabledClasses = disabled ? 'opacity-45 pointer-events-none' : '';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      disabled={onClick ? disabled : undefined}
      className={`group relative flex flex-col text-left rounded-xl border bg-gradient-to-b ${rarity.surfaceTint} ${rarity.borderClass} ${rarity.glowClass} ${interactiveClasses} ${selectedClasses} ${disabledClasses} transition-transform duration-150 overflow-hidden foil-sheen select-none ${
        compact ? 'w-32 sm:w-36 p-2' : 'w-full p-3'
      }`}
    >
      {/* Top Rarity Hairline */}
      <div
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ backgroundColor: rarity.accentHex }}
      />

      {/* Card Header */}
      <div className="flex items-baseline justify-between gap-1.5 mb-1.5">
        <span
          className={`text-[11px] font-medium truncate ${rarity.textClass}`}
        >
          {rarity.label} · {card.element}
        </span>
        {ownedCount !== undefined && (
          <span className="font-mono-stats text-[11px] text-slate-400 shrink-0">
            ×{ownedCount}
          </span>
        )}
      </div>

      {/* Artwork Slot */}
      <div
        className={`relative w-full overflow-hidden rounded-lg border border-white/10 bg-slate-950 ${
          compact ? 'aspect-[4/3]' : 'aspect-square'
        }`}
      >
        {card.imageUrl && !imgFailed ? (
          <img
            src={card.imageUrl}
            alt={card.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <MonsterArtSvg
            element={card.element}
            variant={card.svgVariant}
            accentHex={rarity.accentHex}
          />
        )}

        {inDeckCount !== undefined && inDeckCount > 0 && (
          <div className="absolute bottom-1.5 right-1.5 rounded bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
            En Mazo ({inDeckCount})
          </div>
        )}
      </div>

      {/* Monster Name */}
      <div className="mt-2 min-w-0">
        <h4
          className={`font-display font-bold text-slate-100 truncate ${
            compact ? 'text-xs' : 'text-sm'
          }`}
          title={card.name}
        >
          {card.name}
        </h4>
        {!compact && (
          <p className="text-xs text-slate-400 truncate">{card.title}</p>
        )}
      </div>

      {/* Stats Grid: Fuerza, Resistencia, Técnica */}
      <div
        className={`mt-2 grid grid-cols-3 gap-1 border-t border-white/10 pt-2 ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        <div className="flex flex-col items-center rounded bg-slate-950/60 py-1">
          <span className="flex items-center gap-0.5 text-[10px] text-rose-400 font-medium">
            <Sword className="w-2.5 h-2.5" aria-hidden="true" />
            FUE
          </span>
          <span className="font-mono-stats font-bold text-slate-100">
            {card.fuerza}
          </span>
        </div>

        <div className="flex flex-col items-center rounded bg-slate-950/60 py-1">
          <span className="flex items-center gap-0.5 text-[10px] text-emerald-400 font-medium">
            <Shield className="w-2.5 h-2.5" aria-hidden="true" />
            RES
          </span>
          <span className="font-mono-stats font-bold text-slate-100">
            {card.resistencia}
          </span>
        </div>

        <div className="flex flex-col items-center rounded bg-slate-950/60 py-1">
          <span className="flex items-center gap-0.5 text-[10px] text-sky-400 font-medium">
            <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
            TÉC
          </span>
          <span className="font-mono-stats font-bold text-slate-100">
            {card.tecnica}
          </span>
        </div>
      </div>
    </Tag>
  );
};
