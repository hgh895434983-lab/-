import { AI_TUNING } from '../game/constants';
import type { AiDifficulty, GameMode } from '../game/types';
import { GameLogo } from './GameLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  keyArtSrc: string;
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  isTransitioning?: boolean;
  onModeChange: (mode: GameMode) => void;
  onDifficultyChange: (diff: AiDifficulty) => void;
  onStart: () => void;
}

export function TitleScreen({
  keyArtSrc,
  mode,
  aiDifficulty,
  isTransitioning = false,
  onModeChange,
  onDifficultyChange,
  onStart,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-40 overflow-hidden flex flex-col items-center justify-between bg-[#1b2230] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      {/* Illustrated Key Art Backdrop with subtle live pan */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          src={keyArtSrc}
          alt="转盘战争双堡对峙战场"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-title-pan"
        />
        {/* Measured top & bottom contrast scrims keeping central castles vivid */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0d121c]/75 via-[#131a26]/10 to-[#0d121c]/82" />
      </div>

      {/* Top-right Install / Offline App Trigger */}
      <div className="absolute top-[calc(12px+env(safe-area-inset-top))] right-[calc(12px+env(safe-area-inset-right))] z-20">
        <PWAInstallButton variant="title" />
      </div>

      {/* Upper bespoke Mythic-Eldritch Crest & Title Lockup */}
      <div className="relative z-10 flex flex-col items-center pt-[4vh] sm:pt-[4.5vh] px-4">
        <GameLogo />
      </div>

      {/* Center-bottom action cluster */}
      <div className="relative z-10 flex flex-col items-center gap-3.5 pb-[7vh] px-6 w-full max-w-md">
        <div className="flex items-center p-1 rounded-xl bg-[#11151d]/90 border border-[#a8792d]/55 shadow-xl">
          <button
            type="button"
            disabled={isTransitioning}
            onClick={() => onModeChange('pvp')}
            className={`px-6 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60 ${
              mode === 'pvp'
                ? 'bg-amber-500 text-[#1b1610] shadow-sm'
                : 'text-[#dfd6c3] hover:text-white'
            }`}
          >
            双人对战
          </button>
          <button
            type="button"
            disabled={isTransitioning}
            onClick={() => onModeChange('ai')}
            className={`px-6 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60 ${
              mode === 'ai'
                ? 'bg-amber-500 text-[#1b1610] shadow-sm'
                : 'text-[#dfd6c3] hover:text-white'
            }`}
          >
            人机对战
          </button>
        </div>

        {mode === 'ai' && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#11151d]/85 border border-white/15">
            {(['easy', 'normal', 'hard'] as AiDifficulty[]).map((diff) => (
              <button
                key={diff}
                type="button"
                disabled={isTransitioning}
                onClick={() => onDifficultyChange(diff)}
                className={`px-4 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60 ${
                  aiDifficulty === diff
                    ? 'bg-[#ede4d2] text-[#141210]'
                    : 'text-[#d1c7b2] hover:text-white'
                }`}
              >
                {AI_TUNING[diff].label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          disabled={isTransitioning}
          onClick={onStart}
          className="px-14 py-3.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 active:scale-[0.98] text-[#1a150e] font-bold text-lg tracking-[0.22em] border-2 border-[#fef3c7]/70 shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_24px_rgba(245,158,11,0.28)] transition-all whitespace-nowrap cursor-pointer disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          开始对战
        </button>
      </div>
    </div>
  );
}
