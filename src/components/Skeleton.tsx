import React from 'react';

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

export const SkeletonBlock: React.FC<SkeletonProps> = ({ className = '', style }) => (
  <div aria-hidden="true" className={`th-skeleton ${className}`.trim()} style={style} />
);

export const SkeletonLine: React.FC<SkeletonProps> = ({ className = '', style }) => (
  <div aria-hidden="true" className={`th-skeleton h-3 ${className}`.trim()} style={style} />
);

interface PanelRefreshBarProps {
  active: boolean;
  label?: string;
}

export const PanelRefreshBar: React.FC<PanelRefreshBarProps> = ({ active, label }) => {
  if (!active) return null;

  return (
    <div
      role="progressbar"
      aria-label={label || 'Atualizando dados'}
      data-testid="panel-refresh-bar"
      className="th-refresh-bar-track"
    >
      <div className="th-refresh-bar-indicator" />
    </div>
  );
};
