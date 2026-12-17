import { CARD_BY_ID, STARTER_DECK_IDS } from '../data/cards.ts';
import {
  ClashOutcome,
  MatchCardInstance,
  MatchPlayerState,
  MatchState,
  MonsterCard,
} from '../types/game.ts';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildDeckInstances(deckIds: string[], prefix: string): MatchCardInstance[] {
  const sanitized = deckIds.filter((id) => Boolean(CARD_BY_ID[id])).slice(0, 8);
  while (sanitized.length < 8) {
    sanitized.push(STARTER_DECK_IDS[sanitized.length % STARTER_DECK_IDS.length]);
  }
  return shuffle(
    sanitized.map((cardId, idx) => ({
      instanceId: `${prefix}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      cardId,
    }))
  );
}

export function createMatchState(params: {
  roomId: string;
  mode: 'online' | 'bot';
  player1: { id: string; name: string; deckIds: string[] };
  player2: { id: string; name: string; deckIds: string[] };
}): MatchState {
  const p1All = buildDeckInstances(params.player1.deckIds, 'p1');
  const p2All = buildDeckInstances(params.player2.deckIds, 'p2');

  const p1State: MatchPlayerState = {
    id: params.player1.id,
    name: params.player1.name,
    hand: p1All.slice(0, 5),
    deck: p1All.slice(5),
    retainedCount: 0,
    capturedCards: [],
    survivedCards: [],
  };

  const p2State: MatchPlayerState = {
    id: params.player2.id,
    name: params.player2.name,
    hand: p2All.slice(0, 5),
    deck: p2All.slice(5),
    retainedCount: 0,
    capturedCards: [],
    survivedCards: [],
  };

  // Either player can start randomly ("comienza cualquiera de los dos")
  const p1Starts = Math.random() < 0.5;
  const defenderId = p1Starts ? params.player1.id : params.player2.id;
  const attackerId = p1Starts ? params.player2.id : params.player1.id;

  return {
    roomId: params.roomId,
    mode: params.mode,
    round: 1,
    maxRounds: 8,
    phase: 'PLACE_CENTER',
    defenderId,
    attackerId,
    centerCard: null,
    attackCard: null,
    lastClash: null,
    players: {
      [params.player1.id]: p1State,
      [params.player2.id]: p2State,
    },
    winnerId: null,
    turnDeadline: Date.now() + 30000,
  };
}

export function placeCenterCardInState(
  state: MatchState,
  playerId: string,
  instanceId: string
): MatchState | null {
  if (state.phase !== 'PLACE_CENTER' || state.defenderId !== playerId) return null;
  const player = state.players[playerId];
  if (!player) return null;
  const idx = player.hand.findIndex((c) => c.instanceId === instanceId);
  if (idx === -1) return null;

  const instance = player.hand[idx];
  const card = CARD_BY_ID[instance.cardId];
  if (!card) return null;

  const nextHand = player.hand.filter((_, i) => i !== idx);

  return {
    ...state,
    phase: 'ATTACK_CENTER',
    centerCard: { playerId, instance, card },
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        hand: nextHand,
      },
    },
    turnDeadline: Date.now() + 30000,
  };
}

export function resolveClashMetrics(attackCard: MonsterCard, centerCard: MonsterCard): {
  effectiveFuerza: number;
  effectiveResistencia: number;
  techniqueNote: string | null;
  winnerSide: 'attacker_killed' | 'defender_kept';
} {
  let effectiveFuerza = attackCard.fuerza;
  let effectiveResistencia = centerCard.resistencia;
  let techniqueNote: string | null = null;

  const techDiff = attackCard.tecnica - centerCard.tecnica;
  if (techDiff >= 3) {
    effectiveFuerza += 2;
    techniqueNote = `${attackCard.name} activa Maestría Técnica (+2 Fuerza)`;
  } else if (techDiff <= -3) {
    effectiveResistencia += 2;
    techniqueNote = `${centerCard.name} activa Maestría Técnica (+2 Resistencia)`;
  }

  let winnerSide: 'attacker_killed' | 'defender_kept';
  if (effectiveFuerza > effectiveResistencia) {
    winnerSide = 'attacker_killed';
  } else if (effectiveFuerza === effectiveResistencia && attackCard.tecnica > centerCard.tecnica) {
    winnerSide = 'attacker_killed';
    techniqueNote = `Empate en poder: ${attackCard.name} desempata por mayor Técnica`;
  } else {
    winnerSide = 'defender_kept';
  }

  return {
    effectiveFuerza,
    effectiveResistencia,
    techniqueNote,
    winnerSide,
  };
}

export function attackCenterCardInState(
  state: MatchState,
  playerId: string,
  instanceId: string
): MatchState | null {
  if (state.phase !== 'ATTACK_CENTER' || state.attackerId !== playerId || !state.centerCard) {
    return null;
  }

  const attacker = state.players[playerId];
  const defender = state.players[state.defenderId];
  if (!attacker || !defender) return null;

  const idx = attacker.hand.findIndex((c) => c.instanceId === instanceId);
  if (idx === -1) return null;

  const attackInstance = attacker.hand[idx];
  const attackCard = CARD_BY_ID[attackInstance.cardId];
  const centerCard = state.centerCard.card;
  if (!attackCard) return null;

  const nextAttackerHand = attacker.hand.filter((_, i) => i !== idx);
  const metrics = resolveClashMetrics(attackCard, centerCard);

  let nextDefender = { ...defender };
  let nextAttacker = { ...attacker, hand: nextAttackerHand };
  let winnerPlayerId: string;

  if (metrics.winnerSide === 'attacker_killed') {
    // Attacker kills the center card; attacker's card survives
    winnerPlayerId = attacker.id;
    nextAttacker = {
      ...nextAttacker,
      retainedCount: nextAttacker.retainedCount + 1,
      survivedCards: [...nextAttacker.survivedCards, attackCard],
    };
  } else {
    // Defender resists and keeps BOTH cards ("sino te la quedas")
    winnerPlayerId = defender.id;
    nextDefender = {
      ...nextDefender,
      retainedCount: nextDefender.retainedCount + 2,
      survivedCards: [...nextDefender.survivedCards, centerCard],
      capturedCards: [...nextDefender.capturedCards, attackCard],
    };
  }

  const clash: ClashOutcome = {
    round: state.round,
    defenderId: defender.id,
    attackerId: attacker.id,
    centerCard,
    attackCard,
    effectiveFuerza: metrics.effectiveFuerza,
    effectiveResistencia: metrics.effectiveResistencia,
    techniqueNote: metrics.techniqueNote,
    winnerSide: metrics.winnerSide,
    winnerPlayerId,
  };

  return {
    ...state,
    phase: 'CLASH_RESULT',
    attackCard: { playerId, instance: attackInstance, card: attackCard },
    lastClash: clash,
    players: {
      ...state.players,
      [defender.id]: nextDefender,
      [attacker.id]: nextAttacker,
    },
    turnDeadline: Date.now() + 2500,
  };
}

export function advanceAfterClashInState(state: MatchState): MatchState {
  if (state.phase !== 'CLASH_RESULT') return state;

  const ids = Object.keys(state.players);
  const updatedPlayers: Record<string, MatchPlayerState> = {};

  for (const id of ids) {
    const p = state.players[id];
    if (p.deck.length > 0 && p.hand.length < 5) {
      const [drawn, ...restDeck] = p.deck;
      updatedPlayers[id] = {
        ...p,
        hand: [...p.hand, drawn],
        deck: restDeck,
      };
    } else {
      updatedPlayers[id] = p;
    }
  }

  const anyCardsLeft = ids.some(
    (id) => updatedPlayers[id].hand.length > 0 || updatedPlayers[id].deck.length > 0
  );

  if (!anyCardsLeft || state.round >= state.maxRounds) {
    const [pA, pB] = ids.map((id) => updatedPlayers[id]);
    let winnerId: string | 'DRAW' = 'DRAW';
    if (pA.retainedCount > pB.retainedCount) {
      winnerId = pA.id;
    } else if (pB.retainedCount > pA.retainedCount) {
      winnerId = pB.id;
    } else {
      // Tie-breaker: total Técnica of retained cards
      const techA = [...pA.survivedCards, ...pA.capturedCards].reduce((s, c) => s + c.tecnica, 0);
      const techB = [...pB.survivedCards, ...pB.capturedCards].reduce((s, c) => s + c.tecnica, 0);
      if (techA > techB) winnerId = pA.id;
      else if (techB > techA) winnerId = pB.id;
    }

    return {
      ...state,
      phase: 'GAME_OVER',
      centerCard: null,
      attackCard: null,
      players: updatedPlayers,
      winnerId,
    };
  }

  // Swap roles for next round ("y despues el pone su carta al centro y tu atacas")
  return {
    ...state,
    round: state.round + 1,
    phase: 'PLACE_CENTER',
    defenderId: state.attackerId,
    attackerId: state.defenderId,
    centerCard: null,
    attackCard: null,
    players: updatedPlayers,
    turnDeadline: Date.now() + 30000,
  };
}
