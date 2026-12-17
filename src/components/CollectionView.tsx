import React, { useMemo, useState } from 'react';
import { CARD_BY_ID, MONSTER_CARDS, RARITY_META, RARITY_ORDER } from '../data/cards.ts';
import { PlayerProfile, RarityId } from '../types/game.ts';
import { MonsterCardView } from './MonsterCardView.tsx';
import { Layers, Sparkles, Wand2 } from 'lucide-react';

interface Props {
  profile: PlayerProfile;
  onUpdateDeck: (nextDeck: string[]) => void;
}

export const CollectionView: React.FC<Props> = ({ profile, onUpdateDeck }) => {
  const [rarityFilter, setRarityFilter] = useState<'todas' | RarityId>('todas');
  const [showOnlyOwned, setShowOnlyOwned] = useState(false);

  const deckCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const id of profile.deck) {
      counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, [profile.deck]);

  const uniqueOwnedCount = useMemo(
    () => Object.values(profile.collection).filter((n) => n > 0).length,
    [profile.collection]
  );

  const filteredCards = useMemo(() => {
    return MONSTER_CARDS.filter((card) => {
      if (rarityFilter !== 'todas' && card.rarity !== rarityFilter) return false;
      if (showOnlyOwned && !(profile.collection[card.id] > 0)) return false;
      return true;
    }).sort((a, b) => {
      const ownedA = (profile.collection[a.id] || 0) > 0 ? 1 : 0;
      const ownedB = (profile.collection[b.id] || 0) > 0 ? 1 : 0;
      if (ownedA !== ownedB) return ownedB - ownedA;
      return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
    });
  }, [rarityFilter, showOnlyOwned, profile.collection]);

  const handleToggleCardInDeck = (cardId: string) => {
    const owned = profile.collection[cardId] || 0;
    if (owned <= 0) return;

    const currentInDeck = deckCounts[cardId] || 0;
    // Allow up to min(owned, 2) copies in 8-card deck
    if (currentInDeck > 0 && profile.deck.length >= 8) {
      const idx = profile.deck.indexOf(cardId);
      const next = [...profile.deck];
      next.splice(idx, 1);
      onUpdateDeck(next);
      return;
    }

    if (profile.deck.length < 8 && currentInDeck < Math.min(owned, 2)) {
      onUpdateDeck([...profile.deck, cardId]);
    } else if (currentInDeck > 0) {
      const idx = profile.deck.indexOf(cardId);
      const next = [...profile.deck];
      next.splice(idx, 1);
      onUpdateDeck(next);
    }
  };

  const handleAutoBestDeck = () => {
    const pool: string[] = [];
    const sortedOwned = [...MONSTER_CARDS]
      .filter((c) => (profile.collection[c.id] || 0) > 0)
      .sort(
        (a, b) =>
          b.fuerza + b.resistencia + b.tecnica - (a.fuerza + a.resistencia + a.tecnica)
      );

    for (const card of sortedOwned) {
      const maxCopies = Math.min(profile.collection[card.id] || 0, 2);
      for (let i = 0; i < maxCopies && pool.length < 8; i++) {
        pool.push(card.id);
      }
      if (pool.length >= 8) break;
    }
    if (pool.length === 8) {
      onUpdateDeck(pool);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Mazo Actual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <p className="text-xs font-medium text-amber-400">
            Bestiario · {uniqueOwnedCount} / {MONSTER_CARDS.length} monstruos descubiertos
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-100 text-balance">
            Colección y Mazo de Batalla
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Selecciona 8 cartas para tu mazo de combate. Combina monstruos de alta Fuerza para destruir el centro rival y alta Resistencia para capturar sus cartas.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAutoBestDeck}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              Armar Mejor Mazo
            </button>
            <button
              type="button"
              onClick={() => setShowOnlyOwned((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showOnlyOwned
                  ? 'border-amber-400/60 bg-amber-500/10 text-amber-200'
                  : 'border-white/10 bg-[#121826] text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {showOnlyOwned ? 'Mostrando Obtenidas' : 'Solo Obtenidas'}
            </button>
          </div>
        </div>

        {/* Active 8-card Deck Panel */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#121826] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-slate-100">
                Mazo Activo ({profile.deck.length}/8)
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              {profile.deck.length === 8
                ? 'Listo para combatir'
                : `Faltan ${8 - profile.deck.length} cartas`}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, idx) => {
              const cardId = profile.deck[idx];
              const card = cardId ? CARD_BY_ID[cardId] : null;
              if (!card) {
                return (
                  <div
                    key={idx}
                    className="h-16 rounded-lg border border-dashed border-white/15 bg-slate-950/50 flex items-center justify-center text-xs text-slate-500"
                  >
                    Vacío
                  </div>
                );
              }
              const rarity = RARITY_META[card.rarity];
              return (
                <button
                  key={`${card.id}_${idx}`}
                  type="button"
                  onClick={() => {
                    const next = [...profile.deck];
                    next.splice(idx, 1);
                    onUpdateDeck(next);
                  }}
                  title="Clic para quitar del mazo"
                  className="text-left rounded-lg border border-white/10 bg-[#182032] p-2 hover:border-rose-400/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[10px] font-medium truncate ${rarity.textClass}`}>
                      {rarity.label}
                    </span>
                    <span className="text-[10px] text-slate-500">Quitar</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-100 truncate mt-0.5">
                    {card.name}
                  </p>
                  <p className="font-mono-stats text-[10px] text-slate-400 mt-0.5">
                    F{card.fuerza} · R{card.resistencia} · T{card.tecnica}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Rarity Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setRarityFilter('todas')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            rarityFilter === 'todas'
              ? 'bg-amber-500 text-slate-950 font-semibold'
              : 'bg-[#121826] text-slate-300 hover:text-white border border-white/10'
          }`}
        >
          Todas (36)
        </button>
        {RARITY_ORDER.map((rId) => {
          const meta = RARITY_META[rId];
          const active = rarityFilter === rId;
          return (
            <button
              key={rId}
              type="button"
              onClick={() => setRarityFilter(rId)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-100 text-slate-950 font-semibold'
                  : 'bg-[#121826] text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {filteredCards.map((card) => {
          const owned = profile.collection[card.id] || 0;
          const inDeck = deckCounts[card.id] || 0;
          return (
            <div key={card.id} className={owned === 0 ? 'opacity-45 grayscale' : ''}>
              <MonsterCardView
                card={card}
                ownedCount={owned}
                inDeckCount={inDeck}
                selectable={owned > 0}
                selected={inDeck > 0}
                onClick={owned > 0 ? () => handleToggleCardInDeck(card.id) : undefined}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
