import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CARD_BY_ID, MONSTER_CARDS, STARTER_DECK_IDS } from '../data/cards.ts';
import { MatchState, MonsterCard, PlayerProfile } from '../types/game.ts';
import {
  advanceAfterClashInState,
  attackCenterCardInState,
  createMatchState,
  placeCenterCardInState,
  resolveClashMetrics,
} from '../utils/combat.ts';
import { soundFX } from '../utils/sound.ts';
import { MultiplayerStatus } from '../hooks/useMultiplayer.ts';
import { MonsterCardView } from './MonsterCardView.tsx';
import {
  Bot,
  Copy,
  Globe,
  KeyRound,
  LogOut,
  Search,
  Shield,
  Sword,
  Trophy,
  Users,
  X,
} from 'lucide-react';

interface Props {
  profile: PlayerProfile;
  multiplayer: {
    status: MultiplayerStatus;
    joinQueue: () => void;
    leaveQueue: () => void;
    createPrivateRoom: (isPublic?: boolean) => void;
    cancelRoom: () => void;
    joinPrivateRoom: (code: string) => void;
    placeCenterCard: (instanceId: string) => void;
    attackCenterCard: (instanceId: string) => void;
    forfeitMatch: () => void;
    clearMatch: () => void;
  };
  onChangeName: (name: string) => void;
  onMatchFinished: (result: {
    won: boolean;
    draw: boolean;
    isOnline: boolean;
    clashesWon: number;
  }) => void;
  onGoToCollection: () => void;
}

export const ArenaView: React.FC<Props> = ({
  profile,
  multiplayer,
  onChangeName,
  onMatchFinished,
  onGoToCollection,
}) => {
  const [botMatch, setBotMatch] = useState<MatchState | null>(null);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [hoveredCard, setHoveredCard] = useState<MonsterCard | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const rewardClaimedRef = useRef<string | null>(null);

  const activeMatch = multiplayer.status.matchState || botMatch;
  const isOnline = Boolean(multiplayer.status.matchState);
  const myId = isOnline
    ? multiplayer.status.serverPlayerId || profile.playerId
    : profile.playerId;

  // Trigger audio and end-of-match rewards cleanly once per room
  useEffect(() => {
    if (!activeMatch) {
      rewardClaimedRef.current = null;
      return;
    }

    if (activeMatch.phase === 'CLASH_RESULT' && activeMatch.lastClash) {
      soundFX.playClashHit(activeMatch.lastClash.winnerSide === 'attacker_killed');
    }

    if (
      activeMatch.phase === 'GAME_OVER' &&
      rewardClaimedRef.current !== activeMatch.roomId
    ) {
      rewardClaimedRef.current = activeMatch.roomId;
      const won = activeMatch.winnerId === myId;
      const draw = activeMatch.winnerId === 'DRAW';
      if (won) soundFX.playVictory();
      const myPlayer = activeMatch.players[myId];
      const clashesWon = myPlayer
        ? myPlayer.survivedCards.length
        : 0;
      onMatchFinished({
        won,
        draw,
        isOnline,
        clashesWon,
      });
    }
  }, [activeMatch, isOnline, myId, onMatchFinished]);

  // Bot AI turn handling with realistic delay
  useEffect(() => {
    if (!botMatch || botMatch.mode !== 'bot') return;
    const botId = 'bot_guardian';

    if (botMatch.phase === 'CLASH_RESULT') {
      const timer = window.setTimeout(() => {
        setBotMatch((prev) => (prev ? advanceAfterClashInState(prev) : null));
      }, 1700);
      return () => clearTimeout(timer);
    }

    if (botMatch.phase === 'PLACE_CENTER' && botMatch.defenderId === botId) {
      const timer = window.setTimeout(() => {
        setBotMatch((prev) => {
          if (!prev || prev.phase !== 'PLACE_CENTER' || prev.defenderId !== botId) return prev;
          const hand = prev.players[botId].hand;
          if (hand.length === 0) return prev;
          // Bot picks highest Resistencia card for center
          const sorted = [...hand].sort((a, b) => {
            const ca = CARD_BY_ID[a.cardId];
            const cb = CARD_BY_ID[b.cardId];
            return (cb?.resistencia || 0) - (ca?.resistencia || 0);
          });
          soundFX.playCardPlace();
          return placeCenterCardInState(prev, botId, sorted[0].instanceId) || prev;
        });
      }, 800);
      return () => clearTimeout(timer);
    }

    if (botMatch.phase === 'ATTACK_CENTER' && botMatch.attackerId === botId && botMatch.centerCard) {
      const timer = window.setTimeout(() => {
        setBotMatch((prev) => {
          if (!prev || prev.phase !== 'ATTACK_CENTER' || prev.attackerId !== botId || !prev.centerCard) {
            return prev;
          }
          const hand = prev.players[botId].hand;
          if (hand.length === 0) return prev;
          const centerRes = prev.centerCard.card.resistencia;
          // Bot tries to find minimal card that kills, otherwise lowest Fuerza card to sacrifice
          const mapped = hand
            .map((inst) => ({ inst, card: CARD_BY_ID[inst.cardId] }))
            .filter((x) => Boolean(x.card));
          const killers = mapped
            .filter((x) => resolveClashMetrics(x.card, prev.centerCard!.card).winnerSide === 'attacker_killed')
            .sort((a, b) => a.card.fuerza - b.card.fuerza);
          const chosen =
            killers.length > 0
              ? killers[0].inst.instanceId
              : mapped.sort((a, b) => a.card.fuerza - b.card.fuerza)[0].inst.instanceId;
          return attackCenterCardInState(prev, botId, chosen) || prev;
        });
      }, 850);
      return () => clearTimeout(timer);
    }
  }, [botMatch]);

  const startBotMatch = () => {
    const botPool = MONSTER_CARDS.filter(
      (c) => c.rarity === 'comun' || c.rarity === 'no_comun' || c.rarity === 'raro' || c.rarity === 'epico'
    );
    const botDeck: string[] = [];
    for (let i = 0; i < 8; i++) {
      botDeck.push(botPool[Math.floor(Math.random() * botPool.length)].id);
    }
    const deckToUse = profile.deck.length === 8 ? profile.deck : STARTER_DECK_IDS;
    const match = createMatchState({
      roomId: `bot_${Date.now()}`,
      mode: 'bot',
      player1: { id: profile.playerId, name: profile.name, deckIds: deckToUse },
      player2: { id: 'bot_guardian', name: 'Centinela del Arena (IA)', deckIds: botDeck },
    });
    setBotMatch(match);
  };

  const handlePlayCard = (instanceId: string) => {
    if (!activeMatch) return;
    if (activeMatch.phase === 'PLACE_CENTER' && activeMatch.defenderId === myId) {
      soundFX.playCardPlace();
      if (isOnline) {
        multiplayer.placeCenterCard(instanceId);
      } else {
        setBotMatch((prev) => (prev ? placeCenterCardInState(prev, myId, instanceId) || prev : null));
      }
    } else if (activeMatch.phase === 'ATTACK_CENTER' && activeMatch.attackerId === myId) {
      if (isOnline) {
        multiplayer.attackCenterCard(instanceId);
      } else {
        setBotMatch((prev) => (prev ? attackCenterCardInState(prev, myId, instanceId) || prev : null));
      }
    }
  };

  const handleExitMatch = () => {
    if (isOnline) {
      if (activeMatch?.phase === 'GAME_OVER') {
        multiplayer.clearMatch();
      } else {
        multiplayer.forfeitMatch();
      }
    } else {
      setBotMatch(null);
    }
  };

  const myDeckCards = useMemo(() => {
    const ids = profile.deck.length === 8 ? profile.deck : STARTER_DECK_IDS;
    return ids.map((id) => CARD_BY_ID[id]).filter(Boolean);
  }, [profile.deck]);

  // LOBBY VIEW (When no match is active)
  if (!activeMatch) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left 7 Cols: Online Matchmaking & Arena Entry */}
          <div className="lg:col-span-7 relative rounded-xl border border-white/10 bg-[#121826] overflow-hidden p-6 sm:p-8 flex flex-col justify-between">
            <img
              src="/src/assets/images/game_arena_table_1797523893565.jpg"
              alt="Tablero de batalla de Bestiario Arcano"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/80 to-[#0B0F17]/50 pointer-events-none" />

            <div className="relative z-10 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs font-medium text-amber-400">
                  Arena Multijugador Online · {multiplayer.status.connected ? 'Servidor Conectado' : 'Reconectando...'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 font-mono-stats">
                  <Users className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  {multiplayer.status.onlineCount} en línea · {multiplayer.status.searchingCount} buscando
                </span>
              </div>

              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-100 text-balance leading-tight">
                  Duelo de Monstruos en el Centro
                </h1>
                <p className="mt-2 text-sm text-slate-300 max-w-xl leading-relaxed">
                  Busca partida online contra otros duelistas en tiempo real, reta a un amigo con código privado o entrena contra la IA.
                </p>
              </div>

              {/* Player Name */}
              <div className="max-w-xs">
                <label htmlFor="player-name" className="block text-xs font-medium text-slate-400 mb-1">
                  Nombre de Duelista
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={22}
                  value={profile.name}
                  onChange={(e) => onChangeName(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#0B0F17]/90 px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  placeholder="Tu nombre"
                />
              </div>

              {/* Primary Online Matchmaking Controls */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {!multiplayer.status.searching ? (
                  <button
                    type="button"
                    disabled={!multiplayer.status.connected || profile.deck.length < 8}
                    onClick={multiplayer.joinQueue}
                    className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                    Buscar Partida Online
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={multiplayer.leaveQueue}
                    className="inline-flex items-center gap-2 rounded-lg bg-rose-500/90 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    Cancelar Búsqueda...
                  </button>
                )}

                <button
                  type="button"
                  disabled={profile.deck.length < 8}
                  onClick={startBotMatch}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#182032]/90 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-[#1E293B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Bot className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  Duelo Rápido vs IA
                </button>
              </div>

              {multiplayer.status.searching && (
                <p className="text-xs text-amber-300">
                  Buscando oponente en la cola global... Abre otra pestaña o comparte el enlace para emparejar al instante.
                </p>
              )}
            </div>

            {/* Public & Private Room Bar */}
            <div className="relative z-10 mt-6 pt-5 border-t border-white/10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!multiplayer.status.connected}
                    onClick={() => multiplayer.createPrivateRoom(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    Abrir Mesa Pública
                  </button>

                  <button
                    type="button"
                    disabled={!multiplayer.status.connected}
                    onClick={() => multiplayer.createPrivateRoom(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0F17]/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-amber-400/50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    Crear Sala Privada
                  </button>

                  {multiplayer.status.privateRoomCode && (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(multiplayer.status.privateRoomCode!);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 1800);
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/10 px-3 py-1.5 font-mono-stats text-xs font-bold text-amber-300"
                      >
                        Sala: {multiplayer.status.privateRoomCode}
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span className="text-[10px] font-sans font-normal">
                          {copiedCode ? 'Copiado' : 'Copiar'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={multiplayer.cancelRoom}
                        aria-label="Cerrar sala"
                        className="rounded-lg border border-white/10 p-1.5 text-slate-400 hover:text-rose-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="CÓDIGO"
                    className="w-28 rounded-lg border border-white/15 bg-[#0B0F17]/90 px-3 py-1.5 font-mono-stats text-xs uppercase text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!multiplayer.status.connected || roomCodeInput.trim().length < 4}
                    onClick={() => multiplayer.joinPrivateRoom(roomCodeInput)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    Unirse
                  </button>
                </div>
              </div>

              {/* Open Public Rooms on Server */}
              {multiplayer.status.openRooms.length > 0 && (
                <div className="rounded-lg border border-white/10 bg-[#0B0F17]/80 p-3 space-y-2">
                  <p className="text-[11px] font-medium text-emerald-300">
                    Mesas Públicas Esperando Rival ({multiplayer.status.openRooms.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {multiplayer.status.openRooms.map((room) => (
                      <button
                        key={room.code}
                        type="button"
                        onClick={() => multiplayer.joinPrivateRoom(room.code)}
                        className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 text-xs text-slate-100 hover:bg-emerald-500/20 transition-colors"
                      >
                        <span className="font-semibold">{room.hostName}</span>
                        <span className="font-mono-stats text-emerald-300">
                          Unirse →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {multiplayer.status.roomError && (
              <p className="relative z-10 mt-2 text-xs text-rose-400">
                {multiplayer.status.roomError}
              </p>
            )}
          </div>

          {/* Right 5 Cols: Rules & Active Deck Summary */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-white/10 bg-[#121826] p-6 space-y-5">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-100">
                Reglas del Combate
              </h2>
              <ol className="space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <li>
                  <strong className="text-slate-100">1. Carta al Centro:</strong> Un jugador elegido al azar inicia colocando un monstruo en el centro.
                </li>
                <li>
                  <strong className="text-slate-100">2. Fuerza vs Resistencia:</strong> El rival ataca. Si la <span className="text-rose-400 font-semibold">Fuerza</span> atacante supera tu <span className="text-emerald-400 font-semibold">Resistencia</span>, la mata. Si no, <span className="text-amber-300 font-semibold">te quedas su carta</span>.
                </li>
                <li>
                  <strong className="text-slate-100">3. Técnica y Turnos:</strong> La <span className="text-sky-400 font-semibold">Técnica</span> desempata y da +2 de bono por ventaja de 3+. Después se invierten los papeles.
                </li>
                <li>
                  <strong className="text-slate-100">4. Victoria:</strong> Tras los 8 choques, <strong className="text-amber-300">quien tenga más cartas gana</strong>.
                </li>
              </ol>
            </div>

            <div className="border-t border-white/10 pt-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-medium text-slate-400">
                  Tu Mazo Equipado ({myDeckCards.length}/8)
                </span>
                <button
                  type="button"
                  onClick={onGoToCollection}
                  className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
                >
                  Editar Mazo
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {myDeckCards.map((c, i) => (
                  <div
                    key={`${c.id}_${i}`}
                    className="rounded border border-white/10 bg-[#0B0F17] p-1.5 text-[10px]"
                  >
                    <p className="font-semibold text-slate-200 truncate">{c.name}</p>
                    <p className="font-mono-stats text-slate-400">
                      {c.fuerza}/{c.resistencia}/{c.tecnica}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ACTIVE BATTLE TABLE VIEW
  const playerIds = Object.keys(activeMatch.players);
  const opponentId = playerIds.find((id) => id !== myId) || playerIds[0];
  const me = activeMatch.players[myId];
  const opponent = activeMatch.players[opponentId];

  const isMyDefenseTurn =
    activeMatch.phase === 'PLACE_CENTER' && activeMatch.defenderId === myId;
  const isMyAttackTurn =
    activeMatch.phase === 'ATTACK_CENTER' && activeMatch.attackerId === myId;

  const previewMetrics =
    isMyAttackTurn && hoveredCard && activeMatch.centerCard
      ? resolveClashMetrics(hoveredCard, activeMatch.centerCard.card)
      : null;

  let turnStatusText = 'Esperando jugada del oponente...';
  if (isMyDefenseTurn) {
    turnStatusText = 'Tu turno: Coloca una carta en el centro para defender';
  } else if (isMyAttackTurn) {
    turnStatusText = 'Tu turno: Elige una carta de tu mano para atacar el centro';
  } else if (activeMatch.phase === 'CLASH_RESULT' && activeMatch.lastClash) {
    const c = activeMatch.lastClash;
    turnStatusText =
      c.winnerSide === 'attacker_killed'
        ? `${c.attackCard.name} destruyó a ${c.centerCard.name}`
        : `${c.centerCard.name} resistió y capturó a ${c.attackCard.name}`;
  } else if (activeMatch.phase === 'GAME_OVER') {
    if (activeMatch.winnerId === myId) turnStatusText = '¡Victoria en la Arena!';
    else if (activeMatch.winnerId === 'DRAW') turnStatusText = 'Empate de Duelistas';
    else turnStatusText = 'Derrota en la Arena';
  }

  return (
    <div className="relative rounded-2xl border border-white/10 bg-[#0E1420] overflow-hidden p-4 sm:p-6 space-y-5">
      <img
        src="/src/assets/images/game_arena_table_1797523893565.jpg"
        alt="Superficie de tablero"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
      />
      <div className="absolute inset-0 bg-[#0B0F17]/70 pointer-events-none" />

      {/* Top HUD Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
        <div className="flex items-center gap-4">
          <span className="font-mono-stats text-xs font-semibold text-amber-400">
            Ronda {activeMatch.round}/{activeMatch.maxRounds}
          </span>
          <span className="text-xs text-slate-300">
            {isOnline ? 'Multijugador Online' : 'Práctica vs IA'}
          </span>
        </div>

        <div className="text-xs sm:text-sm font-semibold text-slate-100">
          {turnStatusText}
        </div>

        <button
          type="button"
          onClick={handleExitMatch}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Abandonar
        </button>
      </div>

      {/* Opponent Zone */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3">
        <div>
          <p className="text-sm font-bold text-slate-100">{opponent?.name || 'Rival'}</p>
          <p className="text-xs text-slate-400 font-mono-stats">
            Mano: {opponent?.hand.length ?? 0} · Reserva: {opponent?.deck.length ?? 0}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          {Array.from({ length: opponent?.hand.length ?? 0 }).map((_, idx) => (
            <div
              key={idx}
              className="w-8 h-11 rounded border border-amber-500/35 bg-gradient-to-br from-[#182032] to-slate-950 flex items-center justify-center"
            >
              <div className="w-3 h-3 rotate-45 border border-amber-400/50" />
            </div>
          ))}
        </div>

        <div className="text-right">
          <p className="text-[11px] text-slate-400">Cartas Ganadas</p>
          <p className="font-mono-stats text-xl font-bold text-rose-400">
            {opponent?.retainedCount ?? 0}
          </p>
        </div>
      </div>

      {/* Center Battle Zone */}
      <div className="relative z-10 rounded-xl border border-white/10 bg-[#0B0F17]/80 p-4 sm:p-6 min-h-[270px] flex flex-col items-center justify-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          {/* Center Defender Slot */}
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              Centro ({activeMatch.players[activeMatch.defenderId]?.name})
            </span>
            {activeMatch.centerCard ? (
              <div className="animate-card-enter w-44">
                <MonsterCardView card={activeMatch.centerCard.card} />
              </div>
            ) : (
              <div className="w-44 h-60 rounded-xl border border-dashed border-emerald-400/35 bg-slate-900/50 flex flex-col items-center justify-center text-center p-4">
                <Shield className="w-6 h-6 text-emerald-400/50 mb-2" aria-hidden="true" />
                <span className="text-xs text-slate-400">
                  {isMyDefenseTurn
                    ? 'Selecciona una carta de tu mano'
                    : 'Esperando carta del defensor'}
                </span>
              </div>
            )}
          </div>

          {/* VS / Outcome Indicator */}
          <div className="flex flex-col items-center justify-center text-center max-w-[200px] gap-2">
            <span className="font-display text-2xl font-bold text-amber-400">VS</span>

            {previewMetrics && (
              <div className="rounded-lg border border-white/10 bg-slate-900/90 px-3 py-2 text-xs space-y-1">
                <p className="font-mono-stats text-slate-200">
                  FUE {previewMetrics.effectiveFuerza} vs RES {previewMetrics.effectiveResistencia}
                </p>
                <p
                  className={
                    previewMetrics.winnerSide === 'attacker_killed'
                      ? 'text-rose-400 font-semibold'
                      : 'text-emerald-400 font-semibold'
                  }
                >
                  {previewMetrics.winnerSide === 'attacker_killed'
                    ? '¡La mata! (+1 carta)'
                    : 'Resiste (Rival se la queda)'}
                </p>
                {previewMetrics.techniqueNote && (
                  <p className="text-[11px] text-sky-300">{previewMetrics.techniqueNote}</p>
                )}
              </div>
            )}

            {activeMatch.phase === 'CLASH_RESULT' && activeMatch.lastClash && (
              <div className="animate-clash-impact rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs space-y-1">
                <p className="font-mono-stats text-slate-100 font-bold">
                  FUE {activeMatch.lastClash.effectiveFuerza} vs RES{' '}
                  {activeMatch.lastClash.effectiveResistencia}
                </p>
                <p className="font-semibold text-amber-300">
                  {activeMatch.lastClash.winnerSide === 'attacker_killed'
                    ? '¡Carta del centro destruida!'
                    : '¡Defensor resiste y captura!'}
                </p>
                {activeMatch.lastClash.techniqueNote && (
                  <p className="text-[11px] text-sky-300">
                    {activeMatch.lastClash.techniqueNote}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Attacker Slot */}
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400">
              <Sword className="w-3.5 h-3.5" aria-hidden="true" />
              Atacante ({activeMatch.players[activeMatch.attackerId]?.name})
            </span>
            {activeMatch.attackCard ? (
              <div className="animate-card-enter w-44">
                <MonsterCardView card={activeMatch.attackCard.card} />
              </div>
            ) : (
              <div className="w-44 h-60 rounded-xl border border-dashed border-rose-400/35 bg-slate-900/50 flex flex-col items-center justify-center text-center p-4">
                <Sword className="w-6 h-6 text-rose-400/50 mb-2" aria-hidden="true" />
                <span className="text-xs text-slate-400">
                  {isMyAttackTurn
                    ? 'Haz clic en una carta para atacar'
                    : activeMatch.phase === 'PLACE_CENTER'
                      ? 'Esperando carta al centro'
                      : 'Esperando ataque'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Player Hand & Retained Score */}
      <div className="relative z-10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-950/75 px-4 py-2.5">
          <div>
            <p className="text-sm font-bold text-slate-100">{me?.name || profile.name}</p>
            <p className="text-xs text-slate-400 font-mono-stats">
              Mano: {me?.hand.length ?? 0} · Reserva: {me?.deck.length ?? 0}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Tus Cartas Ganadas</p>
            <p className="font-mono-stats text-xl font-bold text-emerald-400">
              {me?.retainedCount ?? 0}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {me?.hand.map((inst) => {
            const card = CARD_BY_ID[inst.cardId];
            if (!card) return null;
            const canAct = isMyDefenseTurn || isMyAttackTurn;
            return (
              <MonsterCardView
                key={inst.instanceId}
                card={card}
                compact
                selectable={canAct}
                disabled={!canAct}
                onClick={() => handlePlayCard(inst.instanceId)}
                onMouseEnter={() => setHoveredCard(card)}
                onMouseLeave={() => setHoveredCard(null)}
              />
            );
          })}
        </div>
      </div>

      {/* Game Over Modal */}
      {activeMatch.phase === 'GAME_OVER' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-amber-400/40 bg-[#121826] p-6 text-center space-y-5 shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/15 border border-amber-400/40 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-amber-400" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-2xl font-bold text-slate-100">
                {activeMatch.winnerId === myId
                  ? '¡Victoria!'
                  : activeMatch.winnerId === 'DRAW'
                    ? 'Empate'
                    : 'Derrota'}
              </h2>
              <p className="text-sm text-slate-400">
                {multiplayer.status.opponentLeft
                  ? 'Tu rival abandonó la partida.'
                  : 'El jugador con más cartas retenidas y capturadas gana.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-[#0B0F17] p-4">
              <div>
                <p className="text-xs text-slate-400">Tus Cartas</p>
                <p className="font-mono-stats text-2xl font-bold text-emerald-400">
                  {me?.retainedCount ?? 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Cartas del Rival</p>
                <p className="font-mono-stats text-2xl font-bold text-rose-400">
                  {opponent?.retainedCount ?? 0}
                </p>
              </div>
            </div>

            <p className="text-xs font-medium text-amber-300">
              {activeMatch.winnerId === myId
                ? isOnline
                  ? '+220 Oro · +260 XP Pase de Batalla'
                  : '+140 Oro · +180 XP Pase de Batalla'
                : '+65 Oro · +95 XP Pase de Batalla'}
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleExitMatch}
                className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                Volver a la Arena
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
