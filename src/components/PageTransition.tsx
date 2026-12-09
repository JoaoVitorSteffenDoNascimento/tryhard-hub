import React, { useLayoutEffect } from 'react';

interface PageTransitionProps {
  routeKey: string;
  className?: string;
  children: React.ReactNode;
}

export const PageTransition: React.FC<PageTransitionProps> = ({
  routeKey,
  className = '',
  children,
}) => {
  useLayoutEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [routeKey]);

  return (
    <div key={routeKey} data-testid="page-transition" className={`th-page-enter ${className}`.trim()}>
      {children}
    </div>
  );
};
