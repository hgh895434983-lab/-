import { useEffect, useRef } from 'react';

interface MagicTransitionProps {
  active: boolean;
  label?: string;
  onMidpoint: () => void;
  onComplete: () => void;
}

const EMBERS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * 100;
  const isLeft = i % 2 === 0;
  return {
    id: i,
    left: `${8 + (angle * 0.84)}%`,
    bottom: `${8 + ((i * 23) % 55)}%`,
    size: 4 + (i % 4) * 2,
    dx: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 14)}px`,
    delay: `${(i % 7) * 0.06}s`,
    dur: `${0.9 + (i % 4) * 0.14}s`,
    color: isLeft ? '#fde68a' : '#5eead4',
    glow: isLeft ? 'rgba(251,191,36,0.9)' : 'rgba(94,234,212,0.9)',
  };
});

export function MagicTransition({
  active,
  label = '命运转盘启封',
  onMidpoint,
  onComplete,
}: MagicTransitionProps) {
  const midRef = useRef(onMidpoint);
  const doneRef = useRef(onComplete);
  midRef.current = onMidpoint;
  doneRef.current = onComplete;

  useEffect(() => {
    if (!active) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      midRef.current();
      const t = window.setTimeout(() => doneRef.current(), 120);
      return () => window.clearTimeout(t);
    }

    // Swap scene exactly when twin carved gates seal shut at peak glow
    const midTimer = window.setTimeout(() => midRef.current(), 600);
    const endTimer = window.setTimeout(() => doneRef.current(), 1320);

    return () => {
      window.clearTimeout(midTimer);
      window.clearTimeout(endTimer);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-[100] pointer-events-auto overflow-hidden select-none"
      aria-live="polite"
      aria-label={label}
    >
      {/* Left Carved Gate Curtain — Golden Solar Cathedral Aesthetic */}
      <div className="absolute inset-y-0 left-0 w-[52%] bg-[#0c111b] border-r-2 border-amber-400/80 shadow-[20px_0_60px_rgba(0,0,0,0.85)] animate-magic-gate-left overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_50%,rgba(245,158,11,0.24),transparent_62%)]" />
        <div className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(135deg,transparent,transparent_28px,rgba(253,230,138,0.25)_29px,transparent_30px)]" />
        {/* Engraved vertical gold pillar lines */}
        <div className="absolute inset-y-0 right-5 w-px bg-gradient-to-b from-transparent via-amber-300/70 to-transparent" />
        <div className="absolute inset-y-0 right-11 w-px bg-gradient-to-b from-transparent via-amber-500/35 to-transparent" />
        {/* Left half giant etched arc */}
        <svg
          viewBox="0 0 320 640"
          className="absolute right-0 top-1/2 -translate-y-1/2 h-[88%] w-auto opacity-30 pointer-events-none"
          aria-hidden="true"
        >
          <circle cx="320" cy="320" r="240" fill="none" stroke="#fcd34d" strokeWidth="3" strokeDasharray="14 8" />
          <circle cx="320" cy="320" r="180" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M320,80 L190,320 L320,560" fill="none" stroke="#fde68a" strokeWidth="2" />
        </svg>
      </div>

      {/* Right Carved Gate Curtain — Abyssal R'lyeh Eldritch Aesthetic */}
      <div className="absolute inset-y-0 right-0 w-[52%] bg-[#071314] border-l-2 border-teal-400/80 shadow-[-20px_0_60px_rgba(0,0,0,0.85)] animate-magic-gate-right overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_50%,rgba(45,212,191,0.24),transparent_62%)]" />
        <div className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(45deg,transparent,transparent_28px,rgba(94,234,212,0.24)_29px,transparent_30px)]" />
        <div className="absolute inset-y-0 left-5 w-px bg-gradient-to-b from-transparent via-teal-300/70 to-transparent" />
        <div className="absolute inset-y-0 left-11 w-px bg-gradient-to-b from-transparent via-teal-500/35 to-transparent" />
        <svg
          viewBox="0 0 320 640"
          className="absolute left-0 top-1/2 -translate-y-1/2 h-[88%] w-auto opacity-30 pointer-events-none"
          aria-hidden="true"
        >
          <circle cx="0" cy="320" r="240" fill="none" stroke="#5eead4" strokeWidth="3" strokeDasharray="10 10" />
          <circle cx="0" cy="320" r="180" fill="none" stroke="#14b8a6" strokeWidth="1.5" />
          <path d="M0,80 Q130,190 95,320 Q130,450 0,560" fill="none" stroke="#99f6e4" strokeWidth="2" />
        </svg>
      </div>

      {/* Central vertical rift seam beam */}
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[5px] bg-gradient-to-b from-transparent via-white to-transparent shadow-[0_0_28px_8px_rgba(253,230,138,0.65),0_0_46px_14px_rgba(45,212,191,0.5)] animate-magic-seam-glow pointer-events-none" />

      {/* Expanding Arcane-Eldritch Astrolabe Mandala */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="animate-magic-sigil-reveal">
          <svg viewBox="0 0 360 360" className="w-[min(360px,78vmin)] h-[min(360px,78vmin)] drop-shadow-[0_0_26px_rgba(251,191,36,0.55)]">
            <defs>
              <linearGradient id="trSplit" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#5eead4" />
              </linearGradient>
            </defs>
            <circle cx="180" cy="180" r="158" fill="none" stroke="url(#trSplit)" strokeWidth="4" strokeDasharray="16 8" />
            <circle cx="180" cy="180" r="134" fill="rgba(10,14,22,0.5)" stroke="url(#trSplit)" strokeWidth="2.5" />
            {/* 8-point mystic star */}
            <polygon
              points="180,32 206,154 328,180 206,206 180,328 154,206 32,180 154,154"
              fill="none"
              stroke="url(#trSplit)"
              strokeWidth="3"
              opacity="0.92"
            />
            <polygon
              points="284,76 218,162 284,284 198,218 76,284 142,198 76,76 162,142"
              fill="none"
              stroke="#fde68a"
              strokeWidth="1.6"
              opacity="0.65"
            />
            {/* Inner gear ring */}
            <circle cx="180" cy="180" r="78" fill="none" stroke="url(#trSplit)" strokeWidth="3" strokeDasharray="6 6" />
            <circle cx="180" cy="180" r="46" fill="#090d14" stroke="url(#trSplit)" strokeWidth="3.2" />
            {/* Core dual gem */}
            <path d="M180,144 L154,180 L180,216 Z" fill="#f59e0b" />
            <path d="M180,144 L206,180 L180,216 Z" fill="#2dd4bf" />
            <line x1="180" y1="138" x2="180" y2="222" stroke="#ffffff" strokeWidth="2" />
            {/* Cardinal diamond pips */}
            {[0, 90, 180, 270].map((deg) => (
              <rect
                key={deg}
                x="174"
                y="14"
                width="12"
                height="12"
                transform={`rotate(${deg} 180 180) rotate(45 180 20)`}
                fill={deg < 180 ? '#5eead4' : '#fde68a'}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Radiance Flash Burst right at midpoint */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[52vmin] h-[52vmin] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(253,230,138,0.65)_28%,rgba(45,212,191,0.45)_54%,transparent_75%)] animate-magic-flash-burst" />
      </div>

      {/* Rising Magical Embers */}
      <div className="absolute inset-0 pointer-events-none">
        {EMBERS.map((e) => (
          <span
            key={e.id}
            className="absolute rounded-full animate-magic-ember"
            style={{
              left: e.left,
              bottom: e.bottom,
              width: e.size,
              height: e.size,
              backgroundColor: e.color,
              boxShadow: `0 0 12px 2px ${e.glow}`,
              ['--ember-dx' as string]: e.dx,
              ['--ember-delay' as string]: e.delay,
              ['--ember-dur' as string]: e.dur,
            }}
          />
        ))}
      </div>

      {/* Subtle transient mythic inscription under sigil */}
      <div className="absolute inset-x-0 bottom-[16vh] flex justify-center pointer-events-none animate-magic-seam-glow">
        <span
          className="text-sm md:text-base font-bold tracking-[0.42em] text-[#fef3c7] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
