import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'primary' | 'secondary';
  compact?: boolean;
  dashed?: boolean;
  testId?: string;
  className?: string;
}

/**
 * Estado vazio padronizado do Tryhard Hub: cantos retos de 2px,
 * ícone geométrico discreto em slate, mensagem natural e ação direta opcional.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  compact = false,
  dashed = true,
  testId,
  className = '',
}) => {
  const buttonStyle =
    actionVariant === 'primary'
      ? 'bg-[#FF4655] hover:bg-[#FF5B69] border-[#FF4655] text-white'
      : 'bg-[#162433] hover:bg-[#1E3145] border-[#2E465E] hover:border-[#486A8C] text-[#E4ECF3]';

  return (
    <div
      data-testid={testId}
      className={`th-empty-state-enter rounded-none border-2 ${
        dashed ? 'border-dashed border-[#2A3F54]' : 'border-solid border-[#24384C]'
      } bg-[#0F1924]/85 text-center flex flex-col items-center justify-center ${
        compact ? 'px-3.5 py-4 gap-1.5' : 'px-6 py-7 gap-2'
      } ${className}`.trim()}
    >
      {icon && (
        <div
          aria-hidden="true"
          className={`${
            compact ? 'w-7 h-7 mb-0.5' : 'w-9 h-9 mb-1'
          } rounded-none border border-[#24384C] bg-[#13202E] text-[#7F95AA] flex items-center justify-center shrink-0`}
        >
          {icon}
        </div>
      )}

      <div
        className={`font-semibold text-white leading-snug ${
          compact ? 'text-[12px]' : 'text-[14px]'
        }`}
      >
        {title}
      </div>

      {description && (
        <p
          className={`text-[#8599AD] leading-relaxed max-w-[360px] ${
            compact ? 'text-[11px]' : 'text-[12px]'
          }`}
        >
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`th-press rounded-none border-2 font-display font-bold uppercase tracking-[0.06em] cursor-pointer ${buttonStyle} ${
            compact ? 'mt-1.5 h-8 px-3.5 text-[11px]' : 'mt-2 h-9 px-5 text-[12px]'
          }`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
