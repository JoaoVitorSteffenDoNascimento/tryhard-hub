import type { GameCode, GameProfileData, UserProfile } from '../types';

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

export const GAME_ACCENTS: Record<
  GameCode,
  { hex: string; softBg: string; border: string; label: string }
> = {
  VALORANT: {
    hex: '#FF4655',
    softBg: 'rgba(255, 70, 85, 0.14)',
    border: 'rgba(255, 70, 85, 0.48)',
    label: 'VALORANT',
  },
  CS2: {
    hex: '#E5A93C',
    softBg: 'rgba(229, 169, 60, 0.14)',
    border: 'rgba(229, 169, 60, 0.48)',
    label: 'CS2',
  },
  LOL: {
    hex: '#0AC8B9',
    softBg: 'rgba(10, 200, 185, 0.14)',
    border: 'rgba(10, 200, 185, 0.48)',
    label: 'League of Legends',
  },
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
    'Premier 4.000',
    'Premier 8.000',
    'Premier 12.000',
    'Premier 16.000',
    'Premier 20.000+',
    'Prata I',
    'Prata Elite',
    'Ouro Nova I',
    'Ouro Nova II',
    'Ouro Nova III',
    'Ouro Nova Mestre',
    'AK I / Mestre Guardião',
    'AK II / Mestre Guardião II',
    'AK Cruzada',
    'Xerife',
    'Águia I',
    'Águia II',
    'Supremo',
    'Global Elite',
  ],
  LOL: [
    'Ferro IV', 'Ferro III', 'Ferro II', 'Ferro I',
    'Bronze IV', 'Bronze III', 'Bronze II', 'Bronze I',
    'Prata IV', 'Prata III', 'Prata II', 'Prata I',
    'Ouro IV', 'Ouro III', 'Ouro II', 'Ouro I',
    'Platina IV', 'Platina III', 'Platina II', 'Platina I',
    'Esmeralda IV', 'Esmeralda III', 'Esmeralda II', 'Esmeralda I',
    'Diamante IV', 'Diamante III', 'Diamante II', 'Diamante I',
    'Mestre', 'Grão-Mestre', 'Desafiante',
  ],
};

export const ROLES_BY_GAME: Record<GameCode, string[]> = {
  VALORANT: ['Flex', 'Duelista', 'Controlador', 'Iniciador', 'Sentinela'],
  CS2: ['Flex', 'Entry Fragger', 'AWPer', 'Suporte', 'Lurker', 'IGL'],
  LOL: ['Flex', 'Top', 'Jungle', 'Mid', 'ADC', 'Suporte'],
};

export const SLOT_ROLES_BY_GAME: Record<GameCode, string[]> = {
  VALORANT: ['CONTROLADOR', 'DUELISTA', 'INICIADOR', 'SENTINELA', 'FLEX'],
  CS2: ['ENTRY FRAGGER', 'AWPER', 'SUPORTE', 'LURKER', 'IGL'],
  LOL: ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPORTE'],
};

export const ELO_RANGES_BY_GAME: Record<
  GameCode,
  Array<{ value: string; label: string; sampleRank: string }>
> = {
  VALORANT: [
    { value: 'todos', label: 'Todos os Elos', sampleRank: 'Radiante' },
    { value: 'platina3-ascendente1', label: 'Platina III – Ascendente I', sampleRank: 'Platina III' },
    { value: 'ouro1-platina2', label: 'Ouro I – Platina II', sampleRank: 'Ouro I' },
    { value: 'diamante1-imortal1', label: 'Diamante I – Imortal I', sampleRank: 'Diamante I' },
  ],
  CS2: [
    { value: 'todos', label: 'Todos os Ratings / Patentes', sampleRank: 'Premier 16.000' },
    { value: 'cs-premier-0-10k', label: 'Premier até 10.000', sampleRank: 'Premier 8.000' },
    { value: 'cs-premier-10k-20k', label: 'Premier 10.000 – 20.000', sampleRank: 'Premier 16.000' },
    { value: 'cs-premier-20k+', label: 'Premier 20.000+', sampleRank: 'Premier 20.000+' },
    { value: 'cs-prata-ouro', label: 'Prata I – Ouro Nova Mestre', sampleRank: 'Ouro Nova II' },
    { value: 'cs-ak-xerife', label: 'AK I – Xerife', sampleRank: 'AK Cruzada' },
    { value: 'cs-aguia-global', label: 'Águia I – Global Elite', sampleRank: 'Global Elite' },
  ],
  LOL: [
    { value: 'todos', label: 'Todos os Elos', sampleRank: 'Desafiante' },
    { value: 'lol-ferro-prata', label: 'Ferro – Prata', sampleRank: 'Prata I' },
    { value: 'lol-ouro-platina', label: 'Ouro – Platina', sampleRank: 'Platina I' },
    { value: 'lol-esmeralda-diamante', label: 'Esmeralda – Diamante', sampleRank: 'Esmeralda I' },
    { value: 'lol-mestre-desafiante', label: 'Mestre – Desafiante', sampleRank: 'Desafiante' },
  ],
};

export const GAME_META: Record<
  GameCode,
  {
    shortName: string;
    defaultRank: string;
    defaultFilterElo: string;
    identityLabel: string;
    identityPlaceholder: string;
    highlightsTitle: string;
    itemLabel: string;
    pointsUnit: string;
    defaultScore: string;
  }
> = {
  VALORANT: {
    shortName: 'VALORANT',
    defaultRank: 'Platina I',
    defaultFilterElo: 'Platina III – Ascendente I',
    identityLabel: 'Riot ID',
    identityPlaceholder: 'Ex: Steffen#BR1',
    highlightsTitle: 'AGENTES MAIS JOGADOS',
    itemLabel: 'Agente',
    pointsUnit: 'RR',
    defaultScore: '13 - 9',
  },
  CS2: {
    shortName: 'CS2',
    defaultRank: 'Premier 12.000',
    defaultFilterElo: 'Premier 10.000 – 20.000',
    identityLabel: 'Steam ID / Perfil',
    identityPlaceholder: 'Ex: 76561198000000000 ou /id/nick',
    highlightsTitle: 'MAPAS MAIS JOGADOS',
    itemLabel: 'Mapa',
    pointsUnit: 'CS Rating',
    defaultScore: '13 - 10',
  },
  LOL: {
    shortName: 'LoL',
    defaultRank: 'Ouro I',
    defaultFilterElo: 'Ouro – Platina',
    identityLabel: 'Riot ID',
    identityPlaceholder: 'Ex: Steffen#BR1',
    highlightsTitle: 'CAMPEÕES MAIS JOGADOS',
    itemLabel: 'Campeão',
    pointsUnit: 'PDL',
    defaultScore: 'VITÓRIA • 29m',
  },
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

export const CS2_MAPS: Array<{ slug: string; label: string }> = [
  { slug: 'mirage', label: 'Mirage' },
  { slug: 'inferno', label: 'Inferno' },
  { slug: 'ancient', label: 'Ancient' },
  { slug: 'nuke', label: 'Nuke' },
  { slug: 'anubis', label: 'Anubis' },
  { slug: 'dust2', label: 'Dust2' },
  { slug: 'vertigo', label: 'Vertigo' },
  { slug: 'overpass', label: 'Overpass' },
];

export const LOL_CHAMPIONS: Array<{ slug: string; label: string }> = [
  { slug: 'ahri', label: 'Ahri' },
  { slug: 'yasuo', label: 'Yasuo' },
  { slug: 'jinx', label: 'Jinx' },
  { slug: 'leesin', label: 'Lee Sin' },
  { slug: 'thresh', label: 'Thresh' },
  { slug: 'lux', label: 'Lux' },
  { slug: 'zed', label: 'Zed' },
  { slug: 'ezreal', label: 'Ezreal' },
  { slug: 'kaisa', label: "Kai'Sa" },
  { slug: 'darius', label: 'Darius' },
  { slug: 'garen', label: 'Garen' },
  { slug: 'viego', label: 'Viego' },
  { slug: 'orianna', label: 'Orianna' },
  { slug: 'syndra', label: 'Syndra' },
  { slug: 'caitlyn', label: 'Caitlyn' },
  { slug: 'leona', label: 'Leona' },
  { slug: 'nautilus', label: 'Nautilus' },
  { slug: 'akali', label: 'Akali' },
  { slug: 'aatrox', label: 'Aatrox' },
  { slug: 'yone', label: 'Yone' },
];

const VALORANT_SLUGS = new Set(AGENT_OPTIONS.map((a) => a.slug));
const CS2_MAP_SLUGS = new Set(CS2_MAPS.map((m) => m.slug));
const LOL_CHAMP_SLUGS = new Set(LOL_CHAMPIONS.map((c) => c.slug));

export function getHighlightOptionsForGame(game: GameCode): Array<{ slug: string; label: string }> {
  if (game === 'CS2') return CS2_MAPS;
  if (game === 'LOL') return LOL_CHAMPIONS;
  return AGENT_OPTIONS;
}

export function normalizeRoleSlug(game: GameCode, roleName?: string): string {
  const norm = (roleName || 'flex')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (game === 'CS2') {
    if (norm.includes('entry')) return 'entry-fragger';
    if (norm.includes('awp')) return 'awper';
    if (norm.includes('sup')) return 'suporte';
    if (norm.includes('lurk')) return 'lurker';
    if (norm.includes('igl') || norm.includes('capit')) return 'igl';
    return 'flex';
  }
  if (game === 'LOL') {
    if (norm.includes('top')) return 'top';
    if (norm.includes('jung') || norm.includes('selva')) return 'jungle';
    if (norm.includes('mid')) return 'mid';
    if (norm.includes('adc') || norm.includes('atirador')) return 'adc';
    if (norm.includes('sup')) return 'suporte';
    return 'flex';
  }
  return 'flex';
}

export function getRoleAssetForGame(game: GameCode, roleName?: string): string {
  const slug = normalizeRoleSlug(game, roleName);
  if (game === 'CS2') return `/assets/cs2/roles/${slug}.svg`;
  if (game === 'LOL') return `/assets/lol/roles/${slug}.svg`;
  return '/assets/agents/icon-omen.png';
}

export function getVisualAssetForGame(
  game: GameCode,
  slug?: string,
  roleName?: string,
  variant: 'icon' | 'full' = 'icon'
): string {
  const clean = (slug || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]/g, '');

  if (game === 'CS2') {
    if (CS2_MAP_SLUGS.has(clean)) {
      return `/assets/cs2/maps/${clean}.svg`;
    }
    return getRoleAssetForGame('CS2', roleName);
  }
  if (game === 'LOL') {
    if (LOL_CHAMP_SLUGS.has(clean)) {
      return `/assets/lol/champions/${clean}.svg`;
    }
    return '/assets/lol/champions/default.svg';
  }
  const safeVal = VALORANT_SLUGS.has(clean) ? clean : 'omen';
  return `/assets/agents/${variant}-${safeVal}.png`;
}

export function resolveGameProfile(user: UserProfile, game: GameCode): GameProfileData {
  const gp = user.gameProfiles?.[game];
  if (gp && gp.rankTier) {
    return gp;
  }
  if (user.game === game) {
    return {
      rankTier: user.rankTier,
      rankScore: user.rankScore,
      roleName: user.roleName,
      avatarItem: user.avatarAgent,
      kdRatio: user.kdRatio,
      winRate: user.winRate,
      wins: user.wins,
      losses: user.losses,
      adr: user.adr,
      hsPct: user.hsPct,
      topItems: user.topAgents,
      topIcons: user.topAgentsIcons,
      statsVerified: user.statsVerified,
      trackerSource: user.trackerSource,
      trackerSyncedAt: user.trackerSyncedAt,
    };
  }
  const defaultItem = game === 'CS2' ? 'mirage' : game === 'LOL' ? 'ahri' : 'omen';
  return {
    rankTier: GAME_META[game].defaultRank,
    rankScore: 15,
    roleName: ROLES_BY_GAME[game][0] || 'Flex',
    avatarItem: defaultItem,
    kdRatio: 0,
    winRate: 0,
    wins: 0,
    losses: 0,
    adr: 0,
    hsPct: 0,
    rating: 0,
    kda: 0,
    csPerMin: 0,
    kpPct: 0,
    visionPerMin: 0,
    topItems: [],
    topIcons: [defaultItem],
    statsVerified: false,
    trackerSource: 'Declarado pelo usuário',
    trackerSyncedAt: user.trackerSyncedAt,
  };
}
