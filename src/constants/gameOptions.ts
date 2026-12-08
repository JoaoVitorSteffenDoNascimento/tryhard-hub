import type { GameCode } from '../types';

export const PLAY_FREQUENCIES = [
  'Todos os dias',
  '3 a 5x por semana',
  'Fins de semana',
  'Esporádico',
];

export const SCHEDULES = [
  'Manhã (08h – 12h)',
  'Tarde (14h – 18h)',
  'Noite (19h – 23h)',
  'Madrugada (23h – 03h)',
  'Flexível / Fins de Semana',
];

export const OBJECTIVES = [
  'Subir de Elo / Tryhard',
  'Evoluir / Melhorar no Jogo',
  'Scrims / Campeonatos',
  'Competitivo Casual',
  'Diversão / Sem Pressão',
];

export const GAME_LABELS: Record<GameCode, string> = {
  VALORANT: 'VALORANT',
  CS2: 'Counter-Strike 2 (CS2)',
  LOL: 'League of Legends (LoL)',
};

export const RANKS_BY_GAME: Record<GameCode, string[]> = {
  VALORANT: [
    'Ferro I', 'Ferro II', 'Ferro III',
    'Bronze I', 'Bronze II', 'Bronze III',
    'Prata I', 'Prata II', 'Prata III',
    'Ouro I', 'Ouro II', 'Ouro III',
    'Platina I', 'Platina II', 'Platina III',
    'Diamante I', 'Diamante II', 'Diamante III',
    'Ascendente I', 'Ascendente II', 'Ascendente III',
    'Imortal I', 'Imortal II', 'Imortal III',
    'Radiante',
  ],
  CS2: [
    'Prata I', 'Prata Elite',
    'Ouro Nova I', 'Ouro Nova II', 'Ouro Nova III', 'Ouro Nova Mestre',
    'AK I / Mestre Guardião', 'AK II / Mestre Guardião II', 'AK Cruzada',
    'Xerife', 'Águia I', 'Águia II', 'Supremo', 'Global Elite',
  ],
  LOL: [
    'Ferro I', 'Bronze I', 'Prata I', 'Ouro I',
    'Platina I', 'Esmeralda I', 'Diamante I',
    'Mestre', 'Grão-Mestre', 'Desafiante',
  ],
};

export const ROLES_BY_GAME: Record<GameCode, string[]> = {
  VALORANT: ['Flex', 'Duelista', 'Controlador', 'Iniciador', 'Sentinela'],
  CS2: ['Flex', 'Entry Fragger', 'AWPer', 'Lurker', 'IGL', 'Suporte'],
  LOL: ['Flex', 'Top', 'Jungle', 'Mid', 'ADC', 'Suporte'],
};

export const AGENT_OPTIONS: Array<{ slug: string; label: string }> = [
  { slug: 'omen', label: 'Omen' },
  { slug: 'jett', label: 'Jett' },
  { slug: 'reyna', label: 'Reyna' },
  { slug: 'sova', label: 'Sova' },
  { slug: 'sage', label: 'Sage' },
  { slug: 'raze', label: 'Raze' },
  { slug: 'cypher', label: 'Cypher' },
  { slug: 'killjoy', label: 'Killjoy' },
  { slug: 'clove', label: 'Clove' },
  { slug: 'viper', label: 'Viper' },
  { slug: 'skye', label: 'Skye' },
  { slug: 'phoenix', label: 'Phoenix' },
  { slug: 'brimstone', label: 'Brimstone' },
  { slug: 'chamber', label: 'Chamber' },
  { slug: 'fade', label: 'Fade' },
  { slug: 'gekko', label: 'Gekko' },
  { slug: 'iso', label: 'Iso' },
  { slug: 'neon', label: 'Neon' },
  { slug: 'yoru', label: 'Yoru' },
  { slug: 'breach', label: 'Breach' },
  { slug: 'kayo', label: 'KAY/O' },
  { slug: 'astra', label: 'Astra' },
  { slug: 'harbor', label: 'Harbor' },
  { slug: 'deadlock', label: 'Deadlock' },
  { slug: 'vyse', label: 'Vyse' },
  { slug: 'tejo', label: 'Tejo' },
  { slug: 'waylay', label: 'Waylay' },
];
