import React from 'react';

export const Card = ({
  children,
  className = '',
  hoverEffect = false,
  glow = false,
  ...props
}) => {
  return (
    <div
      className={`rounded-xl border glass-panel transition-all duration-300 p-6 ${
        hoverEffect
          ? 'hover:translate-y-[-2px] hover:shadow-xl hover:border-brand-500/50'
          : 'shadow-sm'
      } ${glow ? 'shadow-glow-sm border-brand-500/30' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
