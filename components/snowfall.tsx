'use client';

import { useEffect, useState } from 'react';

type Flake = { left: number; size: number; delay: number; duration: number; drift: number; spin: number; opacity: number };

const FLAKES = 30;
const SHOWN_FOR = 9000; // ms: the last flakes are gone by then

/**
 * A light snowfall for a few seconds, only when the Santa hat season is on (the "xmas" class from
 * app/layout.tsx). Once per visit (session), and never for readers who ask for less motion.
 */
export function Snowfall() {
  const [flakes, setFlakes] = useState<Flake[] | null>(null);

  useEffect(() => {
    try {
      if (!document.documentElement.classList.contains('xmas')) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (sessionStorage.getItem('snow-seen')) return;
      sessionStorage.setItem('snow-seen', '1');
    } catch {
      return;
    }
    setFlakes(
      Array.from({ length: FLAKES }, () => ({
        left: Math.random() * 100,
        size: 10 + Math.random() * 12,
        delay: Math.random() * 2.5,
        duration: 4 + Math.random() * 2.5,
        drift: (Math.random() - 0.5) * 80,
        spin: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 180),
        opacity: 0.6 + Math.random() * 0.4,
      })),
    );
    const timer = setTimeout(() => setFlakes(null), SHOWN_FOR);
    return () => clearTimeout(timer);
  }, []);

  if (!flakes) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {/* One six-armed flake, drawn once and reused by every flake below. */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <g id="roi-snowflake" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <g key={a} transform={`rotate(${a})`}>
                <path d="M0 0V-10.5M0-5.5l-3-3M0-5.5l3-3M0-8.5l-1.8-1.8M0-8.5l1.8-1.8" />
              </g>
            ))}
          </g>
        </defs>
      </svg>
      {flakes.map((f, i) => (
        <svg
          key={i}
          viewBox="-12 -12 24 24"
          className="snowflake"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDelay: `${f.delay}s`,
              animationDuration: `${f.duration}s`,
              '--drift': `${f.drift}px`,
              '--spin': `${f.spin}deg`,
              '--flake-opacity': f.opacity,
            } as React.CSSProperties
          }
        >
          <use href="#roi-snowflake" />
        </svg>
      ))}
    </div>
  );
}
