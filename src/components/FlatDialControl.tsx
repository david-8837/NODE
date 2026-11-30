import React from 'react';
import { GRID_MACRO_ENCODER_SLOT } from '../deviceLayout';

export interface FlatDialControlProps {
  selected: boolean;
  angle: number;
  title: string;
  onClick: () => void;
  isPressed?: boolean;
  dragOver?: boolean;
  dragOverDisallowed?: boolean;
}

export function FlatDialControl({
  selected,
  angle,
  title,
  onClick,
  isPressed = false,
  dragOver = false,
  dragOverDisallowed = false,
}: FlatDialControlProps) {
  const isRedGlow = dragOver && dragOverDisallowed;
  const isBlueGlow = !isRedGlow && (selected || isPressed || dragOver);

  return (
    <button
      data-drop-slot={GRID_MACRO_ENCODER_SLOT}
      onClick={onClick}
      aria-label={`${title}. Click to edit encoder actions`}
      title={title}
      className={`w-[39px] h-[39px] rounded-full relative flex items-center justify-center border-[1.5px] transition-all duration-150 cursor-pointer focus:outline-none select-none ${
        isRedGlow
          ? 'border-[#ef4444] shadow-[0_0_20px_rgba(239,68,68,0.95)] ring-2 ring-red-400/40 z-20'
          : isPressed
          ? 'scale-[0.93] border-[#0051ff] shadow-[0_0_20px_rgba(0,81,255,0.95)] z-20'
          : dragOver
          ? 'border-[#0051ff] shadow-[0_0_16px_rgba(0,81,255,0.85)] z-10'
          : selected
          ? 'border-[#0051ff] shadow-[0_0_16px_rgba(0,81,255,0.85)] z-10'
          : 'border-transparent hover:border-[#0051ff] hover:z-10'
      }`}
    >
      <svg
        width="39"
        height="39"
        viewBox="0 0 40 40"
        className="transition-transform duration-150 pointer-events-none"
        style={{ transform: `rotate(${angle - 45}deg)` }}
      >
        <defs>
          <linearGradient id="dialUpperLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1b1b1b" />
            <stop offset="48%" stopColor="#353535" />
            <stop offset="50%" stopColor="#4c4c4c" />
            <stop offset="52%" stopColor="#262626" />
            <stop offset="100%" stopColor="#333333" />
          </linearGradient>
          <linearGradient id="dialSelectedBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0051ff" />
            <stop offset="49%" stopColor="#0051ff" />
            <stop offset="51%" stopColor="#003ec7" />
            <stop offset="100%" stopColor="#004be8" />
          </linearGradient>
          <linearGradient id="dialDisallowedRed" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="49%" stopColor="#ef4444" />
            <stop offset="51%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#b91c1c" />
          </linearGradient>
        </defs>
        <circle
          cx="20"
          cy="20"
          r="19"
          fill={
            isRedGlow
              ? 'url(#dialDisallowedRed)'
              : isBlueGlow
              ? 'url(#dialSelectedBlue)'
              : 'url(#dialUpperLeft)'
          }
          stroke={isRedGlow ? '#ef4444' : isBlueGlow ? '#0051ff' : '#262626'}
          strokeWidth="0.8"
        />
        <line
          x1="6.5"
          y1="33.5"
          x2="33.5"
          y2="6.5"
          stroke={
            isRedGlow
              ? 'rgba(255,255,255,0.7)'
              : isBlueGlow
              ? 'rgba(255,255,255,0.45)'
              : '#4a4a4a'
          }
          strokeWidth="1.1"
          strokeOpacity="0.7"
        />
      </svg>
    </button>
  );
}

export default FlatDialControl;
