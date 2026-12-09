import React from 'react';
import { TacticalImage } from './TacticalImage';
import type { GameCode } from '../types';

const VALORANT_PNG_MAP: Record<string, string> = {
  'ouro i': 'ouro-1',
  'ouro ii': 'ouro-2',
  'ouro iii': 'ouro-3',
  'platina i': 'platina-1',
  'platina ii': 'platina-2',
  'platina iii': 'platina-3',
  'diamante i': 'diamante-1',
  'diamante ii': 'diamante-2',
  'diamante iii': 'diamante-3',
  'ascendente i': 'ascendente-1',
  'ascendente ii': 'ascendente-2',
  'ascendente iii': 'ascendente-3',
  'imortal i': 'imortal-1',
  'imortal ii': 'imortal-2',
  'imortal iii': 'imortal-3',
  radiante: 'radiante',
};

export function rankTierToSlug(rankTier: string): string {
  const normalized = rankTier
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (VALORANT_PNG_MAP[normalized]) return VALORANT_PNG_MAP[normalized];
  if (normalized.includes('ascendente')) return 'ascendente-1';
  if (normalized.includes('diamante')) return 'diamante-2';
  if (normalized.includes('platina')) return 'platina-3';
  return '';
}

function resolveRankColor(rankTier: string, game?: GameCode): string {
  const n = rankTier
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (game === 'CS2' || n.includes('premier') || n.includes('xerife') || n.includes('aguia') || n.includes('ak') || n.includes('global') || n.includes('supremo')) {
    if (n.includes('20.000') || n.includes('25.000') || n.includes('global')) return '#FACC15';
    if (n.includes('16.000') || n.includes('supremo')) return '#F43F5E';
    if (n.includes('12.000') || n.includes('aguia')) return '#A855F7';
    if (n.includes('8.000') || n.includes('xerife') || n.includes('ak')) return '#38BDF8';
    return '#94A3B8';
  }

  if (n.includes('desafiante') || n.includes('challenger')) return '#FBBF24';
  if (n.includes('grao')) return '#EF4444';
  if (n.includes('mestre') || n.includes('master')) return '#C084FC';
  if (n.includes('diamante')) return '#60A5FA';
  if (n.includes('esmeralda')) return '#2DD4A0';
  if (n.includes('platina')) return '#22D3EE';
  if (n.includes('ouro')) return '#F59E0B';
  if (n.includes('prata')) return '#CBD5E1';
  if (n.includes('bronze')) return '#D97706';
  return '#788896';
}

interface RankBadgeProps {
  rankTier: string;
  game?: GameCode;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export const RankBadge: React.FC<RankBadgeProps> = ({
  rankTier,
  game,
  size = 'sm',
  showLabel = true,
  className = '',
}) => {
  const iconSize = size === 'xs' ? 'w-3.5 h-3.5' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const px = size === 'xs' ? 14 : size === 'sm' ? 16 : 20;
  const valSlug = !game || game === 'VALORANT' ? rankTierToSlug(rankTier) : '';
  const color = resolveRankColor(rankTier, game);

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      {valSlug ? (
        <TacticalImage
          src={`/assets/ranks/${valSlug}.png`}
          alt={rankTier}
          width={px}
          height={px}
          className={`${iconSize} aspect-square object-contain shrink-0`}
        />
      ) : (
        <svg
          viewBox="0 0 24 24"
          width={px}
          height={px}
          className={`${iconSize} aspect-square shrink-0`}
          aria-hidden="true"
        >
          {game === 'CS2' ? (
            <>
              <polygon points="4,3 20,3 22,12 12,21 2,12" fill="#101C28" stroke={color} strokeWidth="2" />
              <line x1="6" y1="10" x2="18" y2="10" stroke={color} strokeWidth="2" />
              <circle cx="12" cy="14" r="2.2" fill={color} />
            </>
          ) : (
            <>
              <polygon points="12,2 21,7 21,16 12,22 3,16 3,7" fill="#101C28" stroke={color} strokeWidth="2" />
              <polygon points="12,6 17,12 12,18 7,12" fill={color} fillOpacity="0.85" />
            </>
          )}
        </svg>
      )}
      {showLabel && <span>{rankTier}</span>}
    </span>
  );
};
