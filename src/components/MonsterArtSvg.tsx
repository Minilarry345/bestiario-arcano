import React from 'react';
import { ElementType } from '../types/game.ts';

interface Props {
  element: ElementType;
  variant: number;
  accentHex: string;
}

const ELEMENT_BG: Record<ElementType, string> = {
  Fuego: 'from-orange-950/90 via-red-950/70 to-slate-950',
  Roca: 'from-stone-900/95 via-amber-950/50 to-slate-950',
  Tormenta: 'from-sky-950/90 via-indigo-950/70 to-slate-950',
  Abismo: 'from-cyan-950/90 via-slate-900/80 to-slate-950',
  Luz: 'from-amber-950/80 via-yellow-950/50 to-slate-950',
  Sombra: 'from-purple-950/85 via-slate-900/90 to-slate-950',
  Éter: 'from-teal-950/85 via-indigo-950/60 to-slate-950',
  Vacío: 'from-slate-900 via-indigo-950/90 to-black',
};

export const MonsterArtSvg: React.FC<Props> = ({ element, variant, accentHex }) => {
  const shapeIndex = variant % 6;

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center bg-gradient-to-br ${ELEMENT_BG[element]} overflow-hidden`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-4/5 h-4/5 drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="46" stroke={accentHex} strokeOpacity="0.22" strokeWidth="1.2" strokeDasharray="4 4" />
        <polygon
          points="60,12 104,36 104,84 60,108 16,84 16,36"
          stroke={accentHex}
          strokeOpacity="0.35"
          strokeWidth="1.5"
          fill="rgba(11,15,23,0.45)"
        />

        {shapeIndex === 0 && (
          <g>
            {/* Horned Dragon Crest */}
            <path
              d="M32 34 L48 48 L60 24 L72 48 L88 34 L82 68 L60 94 L38 68 Z"
              fill={accentHex}
              fillOpacity="0.22"
              stroke={accentHex}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M46 56 L55 62 L48 66 Z M74 56 L65 62 L72 66 Z" fill={accentHex} />
            <path d="M60 44 L66 76 L60 84 L54 76 Z" fill={accentHex} fillOpacity="0.65" />
          </g>
        )}

        {shapeIndex === 1 && (
          <g>
            {/* Armored Titan Shield & Crown */}
            <path
              d="M34 38 L60 26 L86 38 L80 76 L60 94 L40 76 Z"
              fill={accentHex}
              fillOpacity="0.2"
              stroke={accentHex}
              strokeWidth="2.4"
            />
            <rect x="46" y="48" width="28" height="10" rx="2" fill={accentHex} fillOpacity="0.8" />
            <path d="M60 32 V86 M42 64 H78" stroke={accentHex} strokeWidth="2" strokeOpacity="0.65" />
          </g>
        )}

        {shapeIndex === 2 && (
          <g>
            {/* Winged Serpent / Phoenix */}
            <path
              d="M20 44 Q42 26 60 52 Q78 26 100 44 Q84 74 60 90 Q36 74 20 44 Z"
              fill={accentHex}
              fillOpacity="0.22"
              stroke={accentHex}
              strokeWidth="2.2"
            />
            <circle cx="60" cy="54" r="10" stroke={accentHex} strokeWidth="2" fill="rgba(15,23,42,0.85)" />
            <circle cx="60" cy="54" r="4" fill={accentHex} />
          </g>
        )}

        {shapeIndex === 3 && (
          <g>
            {/* Abyssal Leviathan Fangs */}
            <path
              d="M30 74 C30 42, 90 42, 90 74 L76 88 L68 72 L60 90 L52 72 L44 88 Z"
              fill={accentHex}
              fillOpacity="0.22"
              stroke={accentHex}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="47" cy="54" r="4.5" fill={accentHex} />
            <circle cx="73" cy="54" r="4.5" fill={accentHex} />
          </g>
        )}

        {shapeIndex === 4 && (
          <g>
            {/* Astral Eye & Runes */}
            <path
              d="M24 60 Q60 28 96 60 Q60 92 24 60 Z"
              fill={accentHex}
              fillOpacity="0.18"
              stroke={accentHex}
              strokeWidth="2.2"
            />
            <circle cx="60" cy="60" r="14" stroke={accentHex} strokeWidth="2" />
            <polygon points="60,48 66,60 60,72 54,60" fill={accentHex} />
          </g>
        )}

        {shapeIndex === 5 && (
          <g>
            {/* Twin-Blade Chimera */}
            <path
              d="M60 22 L76 48 L96 42 L80 68 L88 92 L60 78 L32 92 L40 68 L24 42 L44 48 Z"
              fill={accentHex}
              fillOpacity="0.2"
              stroke={accentHex}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="60" cy="58" r="8" fill={accentHex} fillOpacity="0.85" />
          </g>
        )}
      </svg>
    </div>
  );
};
