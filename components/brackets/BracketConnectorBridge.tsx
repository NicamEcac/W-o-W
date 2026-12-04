/**
 * WHISPERS OF WAR — BRACKET CONNECTOR BRIDGES (Part 5)
 * Clean, reliable SVG connector paths connecting tournament rounds.
 * Built into the column layout flow to ensure perfect alignment without fragile absolute positioning.
 */

import React from 'react';
import { cn } from '@/lib/utils';

export interface ForkBridgeProps {
  isTopActive?: boolean;
  isBottomActive?: boolean;
  isOutputActive?: boolean;
  className?: string;
  height?: number; // total height in px
}

/**
 * Connects 2 matches (top and bottom) into 1 next match (center)
 */
export const ForkBridge: React.FC<ForkBridgeProps> = ({
  isTopActive = false,
  isBottomActive = false,
  isOutputActive = false,
  className,
  height = 360,
}) => {
  const width = 48;
  const midX = width / 2;
  const topY = height * 0.25;
  const bottomY = height * 0.75;
  const midY = height * 0.5;

  return (
    <div
      className={cn('relative w-12 flex items-center justify-center shrink-0 select-none pointer-events-none', className)}
      style={{ height }}
    >
      <svg
        className="w-full h-full overflow-visible"
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Background / Inactive Track */}
        {/* Top Input to Center */}
        <path
          d={`M 0 ${topY} H ${midX} V ${midY}`}
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Bottom Input to Center */}
        <path
          d={`M 0 ${bottomY} H ${midX} V ${midY}`}
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Center to Output */}
        <path
          d={`M ${midX} ${midY} H ${width}`}
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="2"
          strokeLinecap="square"
        />

        {/* Active Crimson Illuminated Paths */}
        {isTopActive && (
          <path
            d={`M 0 ${topY} H ${midX} V ${midY}`}
            stroke="#E11D2E"
            strokeWidth="2.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
            className="filter drop-shadow-[0_0_8px_rgba(230,57,70,0.8)]"
          />
        )}
        {isBottomActive && (
          <path
            d={`M 0 ${bottomY} H ${midX} V ${midY}`}
            stroke="#E11D2E"
            strokeWidth="2.5"
            strokeLinecap="square"
            strokeLinejoin="miter"
            className="filter drop-shadow-[0_0_8px_rgba(230,57,70,0.8)]"
          />
        )}
        {isOutputActive && (
          <path
            d={`M ${midX} ${midY} H ${width}`}
            stroke="#E11D2E"
            strokeWidth="2.5"
            strokeLinecap="square"
            className="filter drop-shadow-[0_0_8px_rgba(230,57,70,0.8)]"
          />
        )}

        {/* Junction Node */}
        <circle
          cx={midX}
          cy={midY}
          r="3"
          fill={isOutputActive || isTopActive || isBottomActive ? '#E63946' : '#27272A'}
          className={
            isOutputActive || isTopActive || isBottomActive
              ? 'filter drop-shadow-[0_0_6px_rgba(230,57,70,0.9)]'
              : ''
          }
        />
      </svg>
    </div>
  );
};

export interface StraightBridgeProps {
  isActive?: boolean;
  className?: string;
  width?: number;
}

/**
 * Direct horizontal progression line from round to round
 */
export const StraightBridge: React.FC<StraightBridgeProps> = ({
  isActive = false,
  className,
  width = 48,
}) => {
  return (
    <div
      className={cn('relative flex items-center justify-center shrink-0 select-none pointer-events-none', className)}
      style={{ width }}
    >
      <svg
        className="w-full h-4 overflow-visible"
        viewBox={`0 0 ${width} 16`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d={`M 0 8 H ${width}`}
          stroke={isActive ? '#E63946' : 'rgba(255, 255, 255, 0.12)'}
          strokeWidth={isActive ? '2.5' : '2'}
          strokeLinecap="square"
          className={isActive ? 'filter drop-shadow-[0_0_8px_rgba(230,57,70,0.8)]' : ''}
        />
        {isActive && (
          <circle
            cx={width - 2}
            cy="8"
            r="3"
            fill="#E63946"
            className="filter drop-shadow-[0_0_6px_rgba(230,57,70,0.9)]"
          />
        )}
      </svg>
    </div>
  );
};

export interface DropDownBridgeProps {
  isActive?: boolean;
  className?: string;
}

/**
 * Lower Bracket Drop Down Visual Connector
 */
export const DropDownBridge: React.FC<DropDownBridgeProps> = ({
  isActive = false,
  className,
}) => {
  return (
    <div className={cn('flex flex-col items-center gap-1 my-2 text-xs', className)}>
      <div
        className={cn(
          'w-[2px] h-6 rounded-full transition-all',
          isActive ? 'bg-[#E63946] shadow-[0_0_8px_rgba(230,57,70,0.8)]' : 'bg-white/[0.1]'
        )}
      />
      <span
        className={cn(
          'text-[9px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-[2px] border',
          isActive
            ? 'bg-[#C1121F]/20 text-[#E63946] border-[#E63946]/40'
            : 'bg-white/[0.02] text-[#71717A] border-white/[0.04]'
        )}
      >
        Loser drops to Lower Bracket
      </span>
    </div>
  );
};
