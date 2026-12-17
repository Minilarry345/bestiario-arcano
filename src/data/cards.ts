import { MonsterCard, RarityId, RarityMeta } from '../types/game.ts';

export const RARITY_ORDER: RarityId[] = [
  'comun',
  'no_comun',
  'raro',
  'epico',
  'legendario',
  'mitico',
  'celestial',
  'divino',
  'secreto',
];

export const RARITY_META: Record<RarityId, RarityMeta> = {
  comun: {
    id: 'comun',
    label: 'Común',
    order: 1,
    accentHex: '#94A3B8',
    borderClass: 'border-slate-500/40',
    glowClass: 'shadow-none',
    surfaceTint: 'from-slate-800/80 to-slate-900/95',
    textClass: 'text-slate-300',
    duplicateGold: 15,
  },
  no_comun: {
    id: 'no_comun',
    label: 'No Común',
    order: 2,
    accentHex: '#10B981',
    borderClass: 'border-emerald-500/45',
    glowClass: 'shadow-[0_0_20px_-8px_rgba(16,185,129,0.45)]',
    surfaceTint: 'from-emerald-950/60 to-slate-900/95',
    textClass: 'text-emerald-300',
    duplicateGold: 28,
  },
  raro: {
    id: 'raro',
    label: 'Raro',
    order: 3,
    accentHex: '#38BDF8',
    borderClass: 'border-sky-400/50',
    glowClass: 'shadow-[0_0_24px_-8px_rgba(56,189,248,0.5)]',
    surfaceTint: 'from-sky-950/65 to-slate-900/95',
    textClass: 'text-sky-300',
    duplicateGold: 45,
  },
  epico: {
    id: 'epico',
    label: 'Épico',
    order: 4,
    accentHex: '#A855F7',
    borderClass: 'border-purple-400/55',
    glowClass: 'shadow-[0_0_26px_-8px_rgba(168,85,247,0.55)]',
    surfaceTint: 'from-purple-950/65 to-slate-900/95',
    textClass: 'text-purple-300',
    duplicateGold: 80,
  },
  legendario: {
    id: 'legendario',
    label: 'Legendario',
    order: 5,
    accentHex: '#F59E0B',
    borderClass: 'border-amber-400/65',
    glowClass: 'shadow-[0_0_28px_-6px_rgba(245,158,11,0.55)]',
    surfaceTint: 'from-amber-950/60 to-slate-900/95',
    textClass: 'text-amber-300',
    duplicateGold: 140,
  },
  mitico: {
    id: 'mitico',
    label: 'Mítico',
    order: 6,
    accentHex: '#F43F5E',
    borderClass: 'border-rose-400/70',
    glowClass: 'shadow-[0_0_30px_-6px_rgba(244,63,94,0.55)]',
    surfaceTint: 'from-rose-950/65 to-slate-900/95',
    textClass: 'text-rose-300',
    duplicateGold: 220,
  },
  celestial: {
    id: 'celestial',
    label: 'Celestial',
    order: 7,
    accentHex: '#2DD4BF',
    borderClass: 'border-teal-300/75',
    glowClass: 'shadow-[0_0_32px_-4px_rgba(45,212,191,0.55)]',
    surfaceTint: 'from-teal-950/65 to-slate-900/95',
    textClass: 'text-teal-200',
    duplicateGold: 340,
  },
  divino: {
    id: 'divino',
    label: 'Divino',
    order: 8,
    accentHex: '#FACC15',
    borderClass: 'border-yellow-300/85',
    glowClass: 'shadow-[0_0_36px_-4px_rgba(250,204,21,0.65)]',
    surfaceTint: 'from-yellow-950/65 to-slate-900/95',
    textClass: 'text-yellow-200',
    duplicateGold: 520,
  },
  secreto: {
    id: 'secreto',
    label: 'Secreto',
    order: 9,
    accentHex: '#E2E8F0',
    borderClass: 'border-slate-100/90',
    glowClass: 'shadow-[0_0_40px_-4px_rgba(226,232,240,0.65)]',
    surfaceTint: 'from-indigo-950/80 via-slate-900 to-slate-950',
    textClass: 'text-white',
    duplicateGold: 850,
  },
};

export const MONSTER_CARDS: MonsterCard[] = [
  // COMUN (4)
  { id: 'c_trasgo', name: 'Trasgo de Ceniza', title: 'Saqueador de Grietas', rarity: 'comun', element: 'Fuego', fuerza: 4, resistencia: 3, tecnica: 3, svgVariant: 1 },
  { id: 'c_escarabajo', name: 'Escarabajo Basal', title: 'Caparazón Férreo', rarity: 'comun', element: 'Roca', fuerza: 2, resistencia: 5, tecnica: 2, svgVariant: 2 },
  { id: 'c_cuervo', name: 'Cuervo de Bruma', title: 'Vigía del Ocaso', rarity: 'comun', element: 'Sombra', fuerza: 3, resistencia: 3, tecnica: 5, svgVariant: 3 },
  { id: 'c_imp', name: 'Chispa Errante', title: 'Espíritu Voltáico', rarity: 'comun', element: 'Tormenta', fuerza: 5, resistencia: 2, tecnica: 4, svgVariant: 4 },

  // NO COMUN (4)
  { id: 'nc_lobo', name: 'Lobo de Escarcha', title: 'Cazador Silencioso', rarity: 'no_comun', element: 'Tormenta', fuerza: 6, resistencia: 4, tecnica: 6, svgVariant: 5 },
  { id: 'nc_golem_arcilla', name: 'Centinela de Basalto', title: 'Muralla Viva', rarity: 'no_comun', element: 'Roca', fuerza: 4, resistencia: 7, tecnica: 4, svgVariant: 6 },
  { id: 'nc_salamandra', name: 'Salamandra Ígnea', title: 'Llama Danzante', rarity: 'no_comun', element: 'Fuego', fuerza: 7, resistencia: 4, tecnica: 5, svgVariant: 7 },
  { id: 'nc_manta', name: 'Manta del Abismo', title: 'Sombra Pelágica', rarity: 'no_comun', element: 'Abismo', fuerza: 5, resistencia: 6, tecnica: 6, svgVariant: 8 },

  // RARO (4)
  { id: 'r_caballero', name: 'Grifo de Acero', title: 'Lanza de la Cumbre', rarity: 'raro', element: 'Luz', fuerza: 8, resistencia: 7, tecnica: 7, svgVariant: 9 },
  { id: 'r_krakencito', name: 'Pulpo Abisal', title: 'Marea Oculta', rarity: 'raro', element: 'Abismo', fuerza: 7, resistencia: 8, tecnica: 8, svgVariant: 10 },
  { id: 'r_arana', name: 'Viuda Astral', title: 'Tejedora de Hilos', rarity: 'raro', element: 'Sombra', fuerza: 9, resistencia: 5, tecnica: 9, svgVariant: 11 },
  { id: 'r_gargola', name: 'Gárgola Rúnica', title: 'Guardián del Claustro', rarity: 'raro', element: 'Roca', fuerza: 6, resistencia: 10, tecnica: 6, svgVariant: 12 },

  // EPICO (4)
  { id: 'e_titan_obsidiana', name: 'Titán de Obsidiana', title: 'Bastión Fundido', rarity: 'epico', element: 'Roca', fuerza: 9, resistencia: 13, tecnica: 8, imageUrl: '/src/assets/images/monster_titan_hierro_1797523892801.jpg', svgVariant: 13 },
  { id: 'e_quimera', name: 'Quimera de Tormenta', title: 'Triple Tempestad', rarity: 'epico', element: 'Tormenta', fuerza: 12, resistencia: 9, tecnica: 10, svgVariant: 14 },
  { id: 'e_espectro', name: 'Dama del Velo', title: 'Eco Etéreo', rarity: 'epico', element: 'Éter', fuerza: 10, resistencia: 10, tecnica: 12, svgVariant: 15 },
  { id: 'e_ifrit', name: 'Ifrit de Forja', title: 'Señor de las Brasas', rarity: 'epico', element: 'Fuego', fuerza: 13, resistencia: 8, tecnica: 9, svgVariant: 16 },

  // LEGENDARIO (4)
  { id: 'l_valkiria', name: 'Valkiria Ígnea', title: 'Espada del Alba', rarity: 'legendario', element: 'Luz', fuerza: 15, resistencia: 12, tecnica: 13, svgVariant: 17 },
  { id: 'l_leviatan', name: 'Leviatán de Fosa', title: 'Coloso Sumergido', rarity: 'legendario', element: 'Abismo', fuerza: 13, resistencia: 16, tecnica: 11, svgVariant: 18 },
  { id: 'l_behemot', name: 'Behemot Telúrico', title: 'Rompecontinentes', rarity: 'legendario', element: 'Roca', fuerza: 16, resistencia: 14, tecnica: 10, svgVariant: 19 },
  { id: 'l_asesino', name: 'Espectro Umbrío', title: 'Filo del Vacío', rarity: 'legendario', element: 'Sombra', fuerza: 14, resistencia: 11, tecnica: 16, svgVariant: 20 },

  // MITICO (4)
  { id: 'm_hidra', name: 'Hidra del Abismo', title: 'Nueve Fauces Eternas', rarity: 'mitico', element: 'Abismo', fuerza: 17, resistencia: 18, tecnica: 14, svgVariant: 21 },
  { id: 'm_fenix_ceniza', name: 'Fénix de Magma', title: 'Renacer Incandescente', rarity: 'mitico', element: 'Fuego', fuerza: 19, resistencia: 15, tecnica: 16, svgVariant: 22 },
  { id: 'm_coloso_eter', name: 'Autómata de Éter', title: 'Cronómetro Viviente', rarity: 'mitico', element: 'Éter', fuerza: 16, resistencia: 17, tecnica: 18, svgVariant: 23 },
  { id: 'm_wyrm', name: 'Wyrm del Trueno', title: 'Aliento del Cielo', rarity: 'mitico', element: 'Tormenta', fuerza: 20, resistencia: 14, tecnica: 15, svgVariant: 24 },

  // CELESTIAL (4)
  { id: 'ce_serafin', name: 'Serafín Astral', title: 'Heraldo de Orión', rarity: 'celestial', element: 'Luz', fuerza: 21, resistencia: 20, tecnica: 20, svgVariant: 25 },
  { id: 'ce_oraculo', name: 'Oráculo Nebular', title: 'Tejedor de Estrellas', rarity: 'celestial', element: 'Éter', fuerza: 19, resistencia: 22, tecnica: 22, svgVariant: 26 },
  { id: 'ce_grifo_alba', name: 'Soberano del Cénit', title: 'Alas de Diamante', rarity: 'celestial', element: 'Tormenta', fuerza: 23, resistencia: 19, tecnica: 19, svgVariant: 27 },
  { id: 'ce_guardian_luna', name: 'Centinela Lunar', title: 'Escudo de Plata', rarity: 'celestial', element: 'Luz', fuerza: 18, resistencia: 24, tecnica: 20, svgVariant: 28 },

  // DIVINO (4)
  { id: 'd_dragon_solar', name: 'Dragón Solar Divino', title: 'Emperador del Sol', rarity: 'divino', element: 'Fuego', fuerza: 26, resistencia: 24, tecnica: 23, imageUrl: '/src/assets/images/monster_dragon_divino_1797523893190.jpg', svgVariant: 29 },
  { id: 'd_kronos', name: 'Arconte del Tiempo', title: 'Señor de las Eras', rarity: 'divino', element: 'Éter', fuerza: 24, resistencia: 25, tecnica: 26, svgVariant: 30 },
  { id: 'd_atlas', name: 'Coloso Primordial', title: 'Eje del Mundo', rarity: 'divino', element: 'Roca', fuerza: 23, resistencia: 28, tecnica: 22, svgVariant: 31 },
  { id: 'd_nemesis', name: 'Valkiria Suprema', title: 'Juicio Celestial', rarity: 'divino', element: 'Luz', fuerza: 27, resistencia: 22, tecnica: 25, svgVariant: 32 },

  // SECRETO (4)
  { id: 's_fenix_eclipse', name: 'Dragón del Eclipse', title: 'Entidad del Silencio', rarity: 'secreto', element: 'Vacío', fuerza: 30, resistencia: 28, tecnica: 30, imageUrl: '/src/assets/images/monster_espectro_secreto_1797523895740.jpg', svgVariant: 33 },
  { id: 's_vacio', name: 'Devorador de Horizontes', title: 'Singularidad Viva', rarity: 'secreto', element: 'Vacío', fuerza: 32, resistencia: 26, tecnica: 28, svgVariant: 34 },
  { id: 's_omni', name: 'Esfinge del Infinito', title: 'Enigma Absoluto', rarity: 'secreto', element: 'Éter', fuerza: 27, resistencia: 31, tecnica: 31, svgVariant: 35 },
  { id: 's_cero', name: 'Quimera Cero', title: 'Anomalía Primigenia', rarity: 'secreto', element: 'Sombra', fuerza: 29, resistencia: 29, tecnica: 29, svgVariant: 36 },
];

export const CARD_BY_ID: Record<string, MonsterCard> = Object.fromEntries(
  MONSTER_CARDS.map((card) => [card.id, card])
);

export const STARTER_DECK_IDS: string[] = [
  'c_trasgo',
  'c_escarabajo',
  'c_cuervo',
  'c_imp',
  'nc_lobo',
  'nc_golem_arcilla',
  'nc_salamandra',
  'r_caballero',
];
