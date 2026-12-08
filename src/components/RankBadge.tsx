import React from 'react';

export function rankTierToSlug(rankTier: string): string {
  const normalized = rankTier
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const map: Record<string, string> = {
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

  if (map[normalized]) return map[normalized];
  if (normalized.includes('ascendente')) return 'ascendente-1';
  if (normalized.includes('diamante')) return 'diamante-2';
  if (normalized.includes('platina')) return 'platina-3';
  return 'diamante-2';
}

interface RankBadgeProps {
  rankTier: string;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export const RankBadge: React.FC<RankBadgeProps> = ({
  rankTier,
  size = 'sm',
  showLabel = true,
  className = '',
}) => {
  const slug = rankTierToSlug(rankTier);
  const iconSize = size === 'xs' ? 'w-3.5 h-3.5' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <img
        src={`/assets/ranks/${slug}.png`}
        alt={rankTier}
        className={`${iconSize} object-contain shrink-0`}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      {showLabel && <span>{rankTier}</span>}
    </span>
  );
};
