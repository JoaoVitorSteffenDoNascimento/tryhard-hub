import React from 'react';

interface BrandLogoProps {
  showWordmark?: boolean;
  hideWordmarkOnMobile?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  showWordmark = true,
  hideWordmarkOnMobile = false,
  size = 'md',
  className = '',
}) => {
  const iconSizes = {
    sm: 'h-6 w-7',
    md: 'h-7 w-8',
    lg: 'h-12 w-14',
  };

  const textSizes = {
    sm: 'text-[17px]',
    md: 'text-[19px]',
    lg: 'text-[26px]',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Monograma TH fiel à Imagem 1 (silhueta geométrica angulada) */}
      <svg
        viewBox="0 0 110 92"
        className={`${iconSizes[size]} shrink-0 fill-white`}
        aria-hidden="true"
      >
        {/* Perna esquerda / barra superior do T */}
        <polygon points="10,28 74,4 70,19 42,29 29,76 15,67 24,35 6,41" />
        {/* Bloco H direito com corte em V na base */}
        <polygon points="62,23 76,18 68,46 84,40 91,13 105,8 84,84 68,78 76,53 63,58 55,88 37,79 44,54 50,62 56,43" />
      </svg>
      {showWordmark && (
        <span
          className={`font-brand font-bold italic tracking-[0.06em] uppercase text-white leading-none ${
            hideWordmarkOnMobile ? 'hidden sm:inline ' : ''
          }${textSizes[size]}`}
        >
          TRYHARD HUB
        </span>
      )}
    </div>
  );
};
