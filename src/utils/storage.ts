import { STARTER_DECK_IDS } from '../data/cards.ts';
import { PlayerProfile } from '../types/game.ts';

const STORAGE_KEY = 'bestiario_arcano_profile_v1';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialProfile(): PlayerProfile {
  const initialCollection: Record<string, number> = {};
  for (const id of STARTER_DECK_IDS) {
    initialCollection[id] = (initialCollection[id] || 0) + 1;
  }
  return {
    playerId: `local_${Math.random().toString(36).slice(2, 10)}`,
    name: 'Invocador',
    gold: 450,
    gems: 80,
    xp: 220,
    hasGoldPass: false,
    claimedFreeLevels: [],
    claimedGoldLevels: [],
    collection: initialCollection,
    deck: [...STARTER_DECK_IDS],
    lastDailyPackAt: null,
    dailyStreak: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    missionProgress: {
      play_matches: 0,
      win_clashes: 0,
      open_packs: 0,
    },
    claimedMissions: [],
    lastMissionResetDay: todayKey(),
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProfile();
    const parsed = JSON.parse(raw) as PlayerProfile;
    const today = todayKey();
    if (parsed.lastMissionResetDay !== today) {
      parsed.missionProgress = {
        play_matches: 0,
        win_clashes: 0,
        open_packs: 0,
      };
      parsed.claimedMissions = [];
      parsed.lastMissionResetDay = today;
    }
    return {
      ...createInitialProfile(),
      ...parsed,
    };
  } catch {
    return createInitialProfile();
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}
