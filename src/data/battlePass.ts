import { BattlePassReward, DailyMission } from '../types/game.ts';

export const MAX_BATTLE_PASS_LEVEL = 150;
export const GOLD_PASS_COST_GEMS = 300;

export function xpNeededForLevel(level: number): number {
  if (level <= 20) return 150;
  if (level <= 75) return 220;
  if (level <= 120) return 280;
  return 340;
}

export function getBattlePassProgress(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
} {
  let remaining = Math.max(0, totalXp);
  let level = 0;

  for (let lvl = 1; lvl <= MAX_BATTLE_PASS_LEVEL; lvl++) {
    const needed = xpNeededForLevel(lvl);
    if (remaining >= needed) {
      remaining -= needed;
      level = lvl;
    } else {
      return {
        level,
        currentLevelXp: remaining,
        nextLevelXp: needed,
      };
    }
  }

  return {
    level: MAX_BATTLE_PASS_LEVEL,
    currentLevelXp: xpNeededForLevel(MAX_BATTLE_PASS_LEVEL),
    nextLevelXp: xpNeededForLevel(MAX_BATTLE_PASS_LEVEL),
  };
}

export const BATTLE_PASS_LEVELS: BattlePassReward[] = Array.from(
  { length: MAX_BATTLE_PASS_LEVEL },
  (_, index) => {
    const level = index + 1;
    const xpRequired = xpNeededForLevel(level);

    // Special milestone card rewards
    let freeReward: BattlePassReward['freeReward'];
    if (level === 25) {
      freeReward = { type: 'card', cardId: 'e_titan_obsidiana', label: 'Titán de Obsidiana (Épico)' };
    } else if (level === 50) {
      freeReward = { type: 'card', cardId: 'l_valkiria', label: 'Valkiria Ígnea (Legendario)' };
    } else if (level === 75) {
      freeReward = { type: 'card', cardId: 'm_hidra', label: 'Hidra del Abismo (Mítico)' };
    } else if (level === 100) {
      freeReward = { type: 'card', cardId: 'ce_serafin', label: 'Serafín Astral (Celestial)' };
    } else if (level === 125) {
      freeReward = { type: 'card', cardId: 'd_dragon_solar', label: 'Dragón Solar Divino (Divino)' };
    } else if (level === 150) {
      freeReward = { type: 'card', cardId: 's_fenix_eclipse', label: 'Dragón del Eclipse (Secreto)' };
    } else if (level % 10 === 0) {
      freeReward = { type: 'pack', packId: 'sobre_epico', label: 'Sobre Épico de Guerra' };
    } else if (level % 5 === 0) {
      freeReward = { type: 'gems', amount: 25, label: '25 Gemas' };
    } else if (level % 3 === 0) {
      freeReward = { type: 'pack', packId: 'sobre_basico', label: 'Sobre Básico' };
    } else {
      const goldAmount = 60 + Math.floor(level * 2.5);
      freeReward = { type: 'gold', amount: goldAmount, label: `${goldAmount} Oro` };
    }

    let goldReward: BattlePassReward['goldReward'];
    if (level === 15) {
      goldReward = { type: 'card', cardId: 'e_ifrit', label: 'Ifrit de Forja (Épico)' };
    } else if (level === 40) {
      goldReward = { type: 'card', cardId: 'l_leviatan', label: 'Leviatán de Fosa (Legendario)' };
    } else if (level === 65) {
      goldReward = { type: 'card', cardId: 'm_fenix_ceniza', label: 'Fénix de Magma (Mítico)' };
    } else if (level === 90) {
      goldReward = { type: 'card', cardId: 'ce_oraculo', label: 'Oráculo Nebular (Celestial)' };
    } else if (level === 115) {
      goldReward = { type: 'card', cardId: 'd_kronos', label: 'Arconte del Tiempo (Divino)' };
    } else if (level === 140) {
      goldReward = { type: 'card', cardId: 's_vacio', label: 'Devorador de Horizontes (Secreto)' };
    } else if (level === 150) {
      goldReward = { type: 'card', cardId: 's_omni', label: 'Esfinge del Infinito (Secreto)' };
    } else if (level % 10 === 0) {
      goldReward = { type: 'pack', packId: 'sobre_celestial', label: 'Cofre Celestial' };
    } else if (level % 5 === 0) {
      goldReward = { type: 'pack', packId: 'sobre_elemental', label: 'Sobre Elemental' };
    } else if (level % 2 === 0) {
      goldReward = { type: 'gems', amount: 30, label: '30 Gemas' };
    } else {
      const goldAmount = 110 + level * 3;
      goldReward = { type: 'gold', amount: goldAmount, label: `${goldAmount} Oro` };
    }

    return {
      level,
      xpRequired,
      freeReward,
      goldReward,
    };
  }
);

export const DAILY_MISSIONS: DailyMission[] = [
  { id: 'play_matches', title: 'Juega 2 partidas en la Arena', target: 2, rewardXp: 240, rewardGold: 120 },
  { id: 'win_clashes', title: 'Gana 6 choques de cartas', target: 6, rewardXp: 280, rewardGold: 150 },
  { id: 'open_packs', title: 'Abre 1 sobre en la Tienda o Diario', target: 1, rewardXp: 180, rewardGold: 90 },
];
