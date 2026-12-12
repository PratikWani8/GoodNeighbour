import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  darkText?: boolean;
  className?: string;
}

/**
 * GoodNeighbour brand mark rendering /gn_logo.png alongside the GoodNeighbour wordmark.
 */
export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  darkText = true,
  className = '',
}) => {
  const iconDimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textClass =
    size === 'sm'
      ? 'text-lg'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-xl';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${iconDimensions} inline-flex items-center justify-center rounded-xl bg-white p-1 border border-[#F0E5DE] shadow-xs shrink-0 overflow-hidden`}
        aria-hidden="true"
      >
        <img
          src="/gn_logo.png"
          alt=""
          className="h-full w-full object-contain"
        />
      </span>
      <span
        className={`font-display font-bold tracking-tight ${textClass} ${
          darkText ? 'text-[#171717]' : 'text-white'
        }`}
      >
        Good<span className="text-[#FF671A]">Neighbour</span>
      </span>
    </span>
  );
};
