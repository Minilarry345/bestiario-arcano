export type RarityId =
  | 'comun'
  | 'no_comun'
  | 'raro'
  | 'epico'
  | 'legendario'
  | 'mitico'
  | 'celestial'
  | 'divino'
  | 'secreto';

export type ElementType =
  | 'Fuego'
  | 'Roca'
  | 'Tormenta'
  | 'Abismo'
  | 'Luz'
  | 'Sombra'
  | 'Éter'
  | 'Vacío';

export interface RarityMeta {
  id: RarityId;
  label: string;
  order: number;
  accentHex: string;
  borderClass: string;
  glowClass: string;
  surfaceTint: string;
  textClass: string;
  duplicateGold: number;
}

export interface MonsterCard {
  id: string;
  name: string;
  title: string;
  rarity: RarityId;
  element: ElementType;
  fuerza: number;
  resistencia: number;
  tecnica: number;
  imageUrl?: string;
  svgVariant: number;
}

export interface PackDefinition {
  id: string;
  name: string;
  subtitle: string;
  cardsCount: number;
  costGold?: number;
  costGems?: number;
  guaranteedMinRarity: RarityId;
  weights: Record<RarityId, number>;
  accentHex: string;
  imageUrl: string;
}

export interface BattlePassReward {
  level: number;
  xpRequired: number;
  freeReward: {
    type: 'gold' | 'gems' | 'pack' | 'card';
    amount?: number;
    packId?: string;
    cardId?: string;
    label: string;
  };
  goldReward: {
    type: 'gold' | 'gems' | 'pack' | 'card';
    amount?: number;
    packId?: string;
    cardId?: string;
    label: string;
  };
}

export interface DailyMission {
  id: string;
  title: string;
  target: number;
  rewardXp: number;
  rewardGold: number;
}

export interface PlayerProfile {
  playerId: string;
  name: string;
  gold: number;
  gems: number;
  xp: number;
  hasGoldPass: boolean;
  claimedFreeLevels: number[];
  claimedGoldLevels: number[];
  collection: Record<string, number>;
  deck: string[];
  lastDailyPackAt: number | null;
  dailyStreak: number;
  wins: number;
  losses: number;
  draws: number;
  missionProgress: Record<string, number>;
  claimedMissions: string[];
  lastMissionResetDay: string;
}

export interface MatchCardInstance {
  instanceId: string;
  cardId: string;
}

export interface ClashOutcome {
  round: number;
  defenderId: string;
  attackerId: string;
  centerCard: MonsterCard;
  attackCard: MonsterCard;
  effectiveFuerza: number;
  effectiveResistencia: number;
  techniqueNote: string | null;
  winnerSide: 'attacker_killed' | 'defender_kept';
  winnerPlayerId: string;
}

export type MatchPhase = 'PLACE_CENTER' | 'ATTACK_CENTER' | 'CLASH_RESULT' | 'GAME_OVER';

export interface MatchPlayerState {
  id: string;
  name: string;
  hand: MatchCardInstance[];
  deck: MatchCardInstance[];
  retainedCount: number;
  capturedCards: MonsterCard[];
  survivedCards: MonsterCard[];
}

export interface MatchState {
  roomId: string;
  mode: 'online' | 'bot';
  round: number;
  maxRounds: number;
  phase: MatchPhase;
  defenderId: string;
  attackerId: string;
  centerCard: { playerId: string; instance: MatchCardInstance; card: MonsterCard } | null;
  attackCard: { playerId: string; instance: MatchCardInstance; card: MonsterCard } | null;
  lastClash: ClashOutcome | null;
  players: Record<string, MatchPlayerState>;
  winnerId: string | 'DRAW' | null;
  turnDeadline: number;
}
