import { MonsterCard, PackDefinition, RarityId } from '../types/game.ts';
import { MONSTER_CARDS, RARITY_ORDER } from './cards.ts';

export const PACK_DEFINITIONS: PackDefinition[] = [
  {
    id: 'sobre_basico',
    name: 'Sobre Básico de Monstruos',
    subtitle: '3 cartas · Garantiza No Común o superior',
    cardsCount: 3,
    costGold: 100,
    guaranteedMinRarity: 'no_comun',
    accentHex: '#10B981',
    imageUrl: '/src/assets/images/booster_pack_cosmic_1797523892830.jpg',
    weights: {
      comun: 52,
      no_comun: 28,
      raro: 12,
      epico: 5,
      legendario: 2,
      mitico: 0.7,
      celestial: 0.2,
      divino: 0.08,
      secreto: 0.02,
    },
  },
  {
    id: 'sobre_elemental',
    name: 'Sobre Elemental Raro',
    subtitle: '4 cartas · Garantiza Raro o superior',
    cardsCount: 4,
    costGold: 240,
    guaranteedMinRarity: 'raro',
    accentHex: '#38BDF8',
    imageUrl: '/src/assets/images/booster_pack_cosmic_1797523892830.jpg',
    weights: {
      comun: 24,
      no_comun: 30,
      raro: 25,
      epico: 13,
      legendario: 5,
      mitico: 2,
      celestial: 0.7,
      divino: 0.25,
      secreto: 0.05,
    },
  },
  {
    id: 'sobre_epico',
    name: 'Sobre Épico de Guerra',
    subtitle: '5 cartas · Garantiza Épico o superior',
    cardsCount: 5,
    costGold: 520,
    guaranteedMinRarity: 'epico',
    accentHex: '#A855F7',
    imageUrl: '/src/assets/images/booster_pack_cosmic_1797523892830.jpg',
    weights: {
      comun: 10,
      no_comun: 20,
      raro: 28,
      epico: 24,
      legendario: 11,
      mitico: 4.5,
      celestial: 1.8,
      divino: 0.55,
      secreto: 0.15,
    },
  },
  {
    id: 'sobre_celestial',
    name: 'Cofre Celestial y Divino',
    subtitle: '5 cartas · Garantiza Legendario o superior',
    cardsCount: 5,
    costGold: 1150,
    costGems: 90,
    guaranteedMinRarity: 'legendario',
    accentHex: '#2DD4BF',
    imageUrl: '/src/assets/images/booster_pack_cosmic_1797523892830.jpg',
    weights: {
      comun: 0,
      no_comun: 10,
      raro: 22,
      epico: 26,
      legendario: 22,
      mitico: 11,
      celestial: 5.5,
      divino: 2.8,
      secreto: 0.7,
    },
  },
  {
    id: 'sobre_secreto',
    name: 'Reliquia del Eclipse Secreto',
    subtitle: '5 cartas · Garantiza Mítico+ · Alta chance Divino/Secreto',
    cardsCount: 5,
    costGold: 2400,
    costGems: 180,
    guaranteedMinRarity: 'mitico',
    accentHex: '#E2E8F0',
    imageUrl: '/src/assets/images/booster_pack_cosmic_1797523892830.jpg',
    weights: {
      comun: 0,
      no_comun: 0,
      raro: 12,
      epico: 22,
      legendario: 25,
      mitico: 21,
      celestial: 11,
      divino: 6.5,
      secreto: 2.5,
    },
  },
];

export const DAILY_PACK_DEFINITION: PackDefinition = {
  id: 'sobre_diario',
  name: 'Sobre Diario Real',
  subtitle: '4 cartas gratis cada 24h · La racha aumenta la rareza',
  cardsCount: 4,
  guaranteedMinRarity: 'raro',
  accentHex: '#F59E0B',
  imageUrl: '/src/assets/images/booster_pack_cosmic_1797523892830.jpg',
  weights: {
    comun: 20,
    no_comun: 28,
    raro: 25,
    epico: 15,
    legendario: 7,
    mitico: 3,
    celestial: 1.3,
    divino: 0.55,
    secreto: 0.15,
  },
};

function pickRarity(weights: Record<RarityId, number>, minRarity?: RarityId, streakBonus = 0): RarityId {
  const minIdx = minRarity ? RARITY_ORDER.indexOf(minRarity) : 0;
  const eligible = RARITY_ORDER.slice(minIdx);
  const adjustedWeights = eligible.map((rarity, idx) => {
    const base = weights[rarity] || 1;
    // Streak bonus slightly boosts higher rarities
    const boost = 1 + streakBonus * idx * 0.08;
    return base * boost;
  });

  const total = adjustedWeights.reduce((acc, w) => acc + w, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < eligible.length; i++) {
    roll -= adjustedWeights[i];
    if (roll <= 0) {
      return eligible[i];
    }
  }
  return eligible[eligible.length - 1];
}

function randomCardOfRarity(rarity: RarityId): MonsterCard {
  const pool = MONSTER_CARDS.filter((c) => c.rarity === rarity);
  if (pool.length === 0) return MONSTER_CARDS[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function rollPackCards(pack: PackDefinition, streakBonus = 0): MonsterCard[] {
  const drawn: MonsterCard[] = [];
  for (let i = 0; i < pack.cardsCount; i++) {
    const isLastCard = i === pack.cardsCount - 1;
    const rarity = pickRarity(
      pack.weights,
      isLastCard ? pack.guaranteedMinRarity : undefined,
      streakBonus
    );
    drawn.push(randomCardOfRarity(rarity));
  }
  // Sort so best pull reveals at the end for excitement
  return drawn.sort(
    (a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity)
  );
}
