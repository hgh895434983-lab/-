import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { GameOverModal, PauseModal } from './components/GameModals';
import { MagicTransition } from './components/MagicTransition';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SlotConsole } from './components/SlotConsole';
import { TitleScreen } from './components/TitleScreen';
import { BattleEngine } from './game/engine';
import type { AiDifficulty, GameMode, HudSnapshot } from './game/types';

const TITLE_KEY_ART = '/src/assets/images/title_mythic_eldritch_1797833120489.jpg';
const BATTLEFIELD_BG = '/src/assets/images/battlefield_mythic_eldritch_1797833120552.jpg';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BattleEngine | null>(null);
  const transitionActionRef = useRef<(() => void) | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [transition, setTransition] = useState<{ active: boolean; label: string; key: number }>({
    active: false,
    label: '命运转盘启封',
    key: 0,
  });
  const [viewport, setViewport] = useState<{ narrow: boolean; short: boolean }>(() => ({
    narrow: typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    short: typeof window !== 'undefined' ? window.innerHeight <= 520 : false,
  }));

  useEffect(() => {
    const syncViewport = () => {
      setViewport({
        narrow: window.innerWidth < 768,
        short: window.innerHeight <= 520,
      });
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => engineRef.current?.resize());
    return () => cancelAnimationFrame(raf);
  }, [viewport.narrow, viewport.short, hud?.mode]);

  const runWithTransition = useCallback((label: string, action: () => void) => {
    if (transitionActionRef.current) return;
    transitionActionRef.current = action;
    engineRef.current?.playTransition();
    setTransition((prev) => ({ active: true, label, key: prev.key + 1 }));
  }, []);

  const handleTransitionMidpoint = useCallback(() => {
    const fn = transitionActionRef.current;
    if (fn) fn();
  }, []);

  const handleTransitionComplete = useCallback(() => {
    transitionActionRef.current = null;
    setTransition((prev) => ({ ...prev, active: false }));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new BattleEngine(canvas, (snapshot) => setHud(snapshot), BATTLEFIELD_BG);
    engineRef.current = engine;
    engine.start();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);

    // Keyboard edge-triggered input handling (prevents key repeat spam)
    const heldKeys = new Set<string>();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      heldKeys.add(code);

      if (code === 'Escape' || code === 'KeyP') {
        engine.togglePause();
        return;
      }

      // Check current phase via React-independent shortcut helpers inside engine
      if (code === 'KeyW') engine.triggerSpin('p1');
      else if (code === 'KeyS') engine.triggerUpgrade('p1');
      else if (code === 'KeyD') engine.triggerCannon('p1');
      else if (code === 'ArrowUp') engine.triggerSpin('p2');
      else if (code === 'ArrowDown') engine.triggerUpgrade('p2');
      else if (code === 'ArrowLeft') engine.triggerCannon('p2');
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
    };

    const handleBlur = () => {
      heldKeys.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Title screen Enter/Space start shortcut
  useEffect(() => {
    if (!hud || hud.phase !== 'TITLE') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        runWithTransition('命运转盘启封', () => engineRef.current?.startGame());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud?.phase, runWithTransition]);

  const handleModeChange = (mode: GameMode) => engineRef.current?.setMode(mode);
  const handleDifficultyChange = (diff: AiDifficulty) => engineRef.current?.setAiDifficulty(diff);
  const handleStart = () =>
    runWithTransition('命运转盘启封', () => engineRef.current?.startGame());
  const handleRestart = () =>
    runWithTransition('重铸战场结界', () => engineRef.current?.startGame());
  const handlePauseToggle = () => engineRef.current?.togglePause();
  const handleTitle = () =>
    runWithTransition('返回神圣殿堂', () => engineRef.current?.returnToTitle());
  const handleMute = () => engineRef.current?.toggleMute();

  const isPortraitPhone = viewport.narrow && !viewport.short;
  const isLandscapePhone = viewport.short;
  const showMobileAiSingle = isPortraitPhone && hud?.mode === 'ai';

  const headerHeightClass = isLandscapePhone
    ? 'h-[calc(44px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)]'
    : 'h-[calc(52px+env(safe-area-inset-top))] md:h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)]';

  const dockClass = showMobileAiSingle
    ? 'h-[calc(188px+env(safe-area-inset-bottom))] pb-[calc(8px+env(safe-area-inset-bottom))] flex-col gap-1.5'
    : isPortraitPhone
      ? 'h-[calc(284px+env(safe-area-inset-bottom))] pb-[calc(8px+env(safe-area-inset-bottom))] flex-col gap-2'
      : isLandscapePhone
        ? 'h-[calc(140px+env(safe-area-inset-bottom))] pb-[calc(6px+env(safe-area-inset-bottom))] flex-row gap-2'
        : 'h-[calc(196px+env(safe-area-inset-bottom))] pb-[calc(8px+env(safe-area-inset-bottom))] flex-row gap-3';

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden flex flex-col bg-[#161b24] text-[#f4efe4] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      {/* Top Perimeter Match HUD Bar */}
      <header className={`relative z-20 ${headerHeightClass} shrink-0 bg-[#12161d] border-b border-[#8c6d3f]/45 px-2.5 md:px-4 flex items-center justify-between gap-2 md:gap-4`}>
        {/* P1 Fortress & Gold */}
        <div className="flex-1 min-w-0 flex items-center gap-2 md:gap-3">
          <div className="flex flex-col min-w-0 flex-1 max-w-[260px]">
            <div className="flex items-baseline justify-between gap-1 text-[11px] md:text-xs">
              <span className="font-bold text-[#fcd34d] whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>圣冠</span>
              <span className="font-mono tabular-nums text-[#ede4d2] text-[10px] md:text-xs">
                {hud ? `${hud.p1.hp}` : '1600'}
                <span className="hidden md:inline">{hud ? ` / ${hud.p1.maxHp}` : ' / 1600'}</span>
              </span>
            </div>
            <div className="mt-0.5 md:mt-1 h-2 md:h-2.5 rounded-sm bg-[#0b0e13] overflow-hidden border border-[#8c6d3f]/40">
              <div
                className="h-full bg-gradient-to-r from-[#2563eb] via-[#60a5fa] to-[#fde68a] transition-transform duration-150 origin-left"
                style={{
                  transform: `scaleX(${hud ? Math.max(0, hud.p1.hp / hud.p1.maxHp) : 1})`,
                }}
              />
            </div>
          </div>

          <div className="shrink-0 pl-1.5 md:pl-2 border-l border-white/10 flex flex-col leading-tight">
            <span className="text-[9px] md:text-[11px] text-[#9e9480]">金币</span>
            <span className="font-mono tabular-nums text-xs md:text-sm font-bold text-amber-300">
              {hud ? hud.p1.gold : 95}
              <span className="hidden sm:inline text-[11px] font-normal text-amber-200/70 ml-1">
                +{hud ? hud.p1.incomePerSec : 17}/s
              </span>
            </span>
          </div>
        </div>

        {/* Center Clock & Utility Controls */}
        <div className="shrink-0 flex items-center gap-1 md:gap-2">
          <span className="hidden sm:inline font-mono tabular-nums text-sm md:text-base font-bold text-[#ede4d2] tracking-wider px-1.5">
            {hud ? formatClock(hud.elapsed) : '00:00'}
          </span>
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={handleMute}
            aria-label={hud?.muted ? '开启音效' : '静音'}
            className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-[#202731] hover:bg-[#2c3543] border border-white/10 flex items-center justify-center text-[#dcd2bd] transition-colors cursor-pointer"
          >
            {hud?.muted ? <VolumeX className="w-3.5 h-3.5 md:w-4 md:h-4" /> : <Volume2 className="w-3.5 h-3.5 md:w-4 md:h-4" />}
          </button>
          <button
            type="button"
            onClick={handlePauseToggle}
            aria-label={hud?.phase === 'PAUSED' ? '继续' : '暂停'}
            className="w-7 h-7 md:w-8 md:h-8 rounded-lg bg-[#202731] hover:bg-[#2c3543] border border-white/10 flex items-center justify-center text-[#dcd2bd] transition-colors cursor-pointer"
          >
            {hud?.phase === 'PAUSED' ? <Play className="w-3.5 h-3.5 md:w-4 md:h-4" /> : <Pause className="w-3.5 h-3.5 md:w-4 md:h-4" />}
          </button>
        </div>

        {/* P2 Gold & Fortress */}
        <div className="flex-1 min-w-0 flex items-center justify-end gap-2 md:gap-3">
          <div className="shrink-0 pr-1.5 md:pr-2 border-r border-white/10 flex flex-col items-end leading-tight">
            <span className="text-[9px] md:text-[11px] text-[#8ba09e]">秘银</span>
            <span className="font-mono tabular-nums text-xs md:text-sm font-bold text-[#5eead4]">
              <span className="hidden sm:inline text-[11px] font-normal text-[#99f6e4]/70 mr-1">
                +{hud ? hud.p2.incomePerSec : 17}/s
              </span>
              {hud ? hud.p2.gold : 95}
            </span>
          </div>

          <div className="flex flex-col min-w-0 flex-1 max-w-[260px]">
            <div className="flex items-baseline justify-between gap-1 text-[11px] md:text-xs">
              <span className="font-mono tabular-nums text-[#ede4d2] text-[10px] md:text-xs">
                {hud ? `${hud.p2.hp}` : '1600'}
                <span className="hidden md:inline">{hud ? ` / ${hud.p2.maxHp}` : ' / 1600'}</span>
              </span>
              <span className="font-bold text-[#5eead4] whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
                深渊
              </span>
            </div>
            <div className="mt-0.5 md:mt-1 h-2 md:h-2.5 rounded-sm bg-[#0b0e13] overflow-hidden border border-[#2d7870]/45">
              <div
                className="h-full bg-gradient-to-l from-[#14b8a6] via-[#2dd4bf] to-[#99f6e4] transition-transform duration-150 origin-right"
                style={{
                  transform: `scaleX(${hud ? Math.max(0, hud.p2.hp / hud.p2.maxHp) : 1})`,
                }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Isolated Full-Width 2D Battlefield Canvas */}
      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas ref={canvasRef} className="block w-full h-full" />

        {/* Transient center-top event callout banner (no backdrop-filter, pointer-events: none) */}
        {hud?.banner && hud.phase === 'PLAYING' && (
          <div className="pointer-events-none absolute top-3 md:top-4 inset-x-0 flex justify-center z-10 px-3">
            <div
              key={hud.banner.id}
              className={`px-4 md:px-5 py-1 md:py-1.5 rounded-lg border font-bold text-xs md:text-sm tracking-wide shadow-lg animate-banner-sweep max-w-full truncate ${
                hud.banner.tier === 'multi' || hud.banner.tier === 'jackpot'
                  ? 'bg-[#2b1e0a]/95 border-amber-400 text-amber-200'
                  : hud.banner.tier === 'cannon'
                    ? 'bg-[#2d1616]/95 border-orange-400 text-orange-200'
                    : hud.banner.team === 'p1'
                      ? 'bg-[#142033]/95 border-[#d9a441] text-[#fde68a]'
                      : 'bg-[#0e2625]/95 border-[#2dd4bf] text-[#99f6e4]'
              }`}
            >
              {hud.banner.text}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Docked Relic Consoles (Responsive for Android, iOS & macOS) */}
      <section className={`relative z-20 ${dockClass} shrink-0 bg-[#0d1117] border-t border-[#8c6d3f]/45 px-2 md:px-3 pt-1.5 md:pt-2 flex items-stretch`}>
        {hud && showMobileAiSingle ? (
          <>
            <div className="h-[24px] shrink-0 px-2.5 rounded-lg bg-[#11191a] border border-[#2d7870]/45 flex items-center justify-between text-[11px] gap-2">
              <span className="font-bold text-[#5eead4] whitespace-nowrap" style={{ fontFamily: 'var(--font-display)' }}>
                深渊密教 · 电脑
              </span>
              <span className="text-[#c9bfa8] truncate">
                {hud.p2.lastOutcome?.won ? hud.p2.lastOutcome.headline : `${hud.p2.turretName} · 兵力 ${hud.p2.unitCount}`}
              </span>
            </div>
            <SlotConsole
              state={hud.p1}
              keys={{ spin: 'W', upgrade: 'S', cannon: 'D' }}
              onSpin={() => engineRef.current?.triggerSpin('p1')}
              onUpgrade={() => engineRef.current?.triggerUpgrade('p1')}
              onCannon={() => engineRef.current?.triggerCannon('p1')}
            />
          </>
        ) : hud ? (
          <>
            <SlotConsole
              state={hud.p1}
              keys={{ spin: 'W', upgrade: 'S', cannon: 'D' }}
              compact={isPortraitPhone || isLandscapePhone}
              onSpin={() => engineRef.current?.triggerSpin('p1')}
              onUpgrade={() => engineRef.current?.triggerUpgrade('p1')}
              onCannon={() => engineRef.current?.triggerCannon('p1')}
            />
            <SlotConsole
              state={hud.p2}
              keys={{ spin: '↑', upgrade: '↓', cannon: '←' }}
              compact={isPortraitPhone || isLandscapePhone}
              onSpin={() => engineRef.current?.triggerSpin('p2')}
              onUpgrade={() => engineRef.current?.triggerUpgrade('p2')}
              onCannon={() => engineRef.current?.triggerCannon('p2')}
            />
          </>
        ) : null}
      </section>

      {/* Full-Viewport Title Screen Overlay */}
      {(!hud || hud.phase === 'TITLE') && (
        <TitleScreen
          keyArtSrc={TITLE_KEY_ART}
          mode={hud?.mode ?? 'pvp'}
          aiDifficulty={hud?.aiDifficulty ?? 'normal'}
          isTransitioning={transition.active}
          onModeChange={handleModeChange}
          onDifficultyChange={handleDifficultyChange}
          onStart={handleStart}
        />
      )}

      {/* Pause Modal */}
      {hud?.phase === 'PAUSED' && (
        <PauseModal
          onResume={handlePauseToggle}
          onRestart={handleRestart}
          onTitle={handleTitle}
        />
      )}

      {/* Game Over Victory Modal */}
      {hud?.phase === 'GAME_OVER' && (
        <GameOverModal snapshot={hud} onRestart={handleRestart} onTitle={handleTitle} />
      )}

      {/* Offline Connectivity Notice */}
      <OfflineIndicator />

      {/* Fantasy Gate Transition Screen */}
      <MagicTransition
        key={transition.key}
        active={transition.active}
        label={transition.label}
        onMidpoint={handleTransitionMidpoint}
        onComplete={handleTransitionComplete}
      />
    </div>
  );
}
