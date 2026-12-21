import { ArrowUpCircle, Flame, RotateCw } from 'lucide-react';
import { FACTION_UNIT_NAMES, MAX_UNITS_PER_TEAM } from '../game/constants';
import type { PlayerHudState } from '../game/types';
import { UnitIcon } from './UnitIcon';

interface SlotConsoleProps {
  state: PlayerHudState;
  keys: { spin: string; upgrade: string; cannon: string };
  compact?: boolean;
  onSpin: () => void;
  onUpgrade: () => void;
  onCannon: () => void;
}

const CELL_CENTERS: Array<[number, number]> = [
  [16.6, 16.6], [50, 16.6], [83.4, 16.6],
  [16.6, 50],   [50, 50],   [83.4, 50],
  [16.6, 83.4], [50, 83.4], [83.4, 83.4],
];

export function SlotConsole({
  state,
  keys,
  compact = false,
  onSpin,
  onUpgrade,
  onCannon,
}: SlotConsoleProps) {
  const isP1 = state.team === 'p1';
  const canSpin =
    !state.isAi &&
    !state.spinning &&
    state.gold >= state.spinCost &&
    state.unitCount < MAX_UNITS_PER_TEAM;
  const isMaxLv = state.wheelLevel >= state.maxWheelLevel;
  const canUpgrade =
    !state.isAi &&
    !isMaxLv &&
    state.upgradeCost !== null &&
    state.gold >= state.upgradeCost;
  const cannonReady = state.cannonCharge >= 100;
  const canCannon = !state.isAi && cannonReady;

  const panelBorder = isP1 ? 'border-[#b48938]/55' : 'border-[#2d7870]/60';
  const frameBorder = isP1 ? 'border-[#a8792d]' : 'border-[#31756d]';
  const panelBg = isP1 ? 'bg-[#171c24]' : 'bg-[#131b1c]';
  const accentBtn = isP1
    ? 'bg-gradient-to-b from-[#2f5b9e] to-[#1e3c6d] hover:from-[#386ab6] hover:to-[#244882] border-[#d9a441]/50 text-[#fef3c7]'
    : 'bg-gradient-to-b from-[#246960] to-[#16453f] hover:from-[#2c7d73] hover:to-[#1b544d] border-[#5eead4]/45 text-[#ccfbf1]';
  const titleColor = isP1 ? 'text-[#fcd34d]' : 'text-[#5eead4]';
  const payStrokeOuter = isP1 ? '#b45309' : '#0f766e';
  const payStrokeInner = isP1 ? '#fef08a' : '#99f6e4';

  const winSet = new Set(state.winningCells);
  const hasWins = state.winningLines.length > 0 && !state.spinning;
  const outcome = state.lastOutcome;
  const names = FACTION_UNIT_NAMES[state.team];
  const isGrand = hasWins && Boolean(outcome?.isGrandJackpot);
  const winRarity = hasWins ? outcome?.highestRarity ?? 'common' : 'common';

  const frameGlowClass = isGrand
    ? isP1
      ? 'animate-rarity-epic border-[#fde047]'
      : 'animate-rarity-eldritch border-[#5eead4]'
    : hasWins && (winRarity === 'rare' || winRarity === 'bonus')
      ? isP1
        ? 'border-[#fbbf24] shadow-[0_0_16px_rgba(251,191,36,0.5)]'
        : 'border-[#2dd4bf] shadow-[0_0_16px_rgba(45,212,191,0.5)]'
      : frameBorder;

  const gridSizeClass = compact
    ? 'w-[104px] h-[98px] gap-0.5'
    : 'w-[116px] h-[108px] md:w-[152px] md:h-[142px] gap-0.5 md:gap-1';
  const iconSizeClass = compact
    ? 'w-[20px] h-[20px]'
    : 'w-[22px] h-[22px] md:w-[28px] md:h-[28px]';
  const spinHeightClass = compact ? 'h-[36px] text-xs px-2' : 'h-[40px] md:h-[50px] text-xs md:text-sm px-2.5 md:px-3';
  const subHeightClass = compact ? 'h-[32px] text-[11px] px-1.5' : 'h-[34px] md:h-[42px] text-[11px] md:text-xs px-2 md:px-2.5';

  return (
    <div
      className={`flex-1 min-w-0 h-full ${panelBg} border ${panelBorder} rounded-xl ${
        compact ? 'px-2 py-1.5 gap-2' : 'px-2.5 md:px-3 py-1.5 md:py-2 gap-2 md:gap-3'
      } flex items-center shadow-xl transition-shadow`}
    >
      {/* Left: 3x3 Ancient Relic Nine-Grid */}
      <div className={`relative ${compact ? 'p-1' : 'p-1 md:p-1.5'} rounded-lg bg-[#0d1116] border-2 ${frameGlowClass} shadow-inner shrink-0 transition-all`}>
        <div className={`relative grid grid-cols-3 ${gridSizeClass}`}>
          {state.gridSymbols.map((sym, idx) => {
            const col = idx % 3;
            const isLocked = state.colLocked[col];
            const isSpinningCell = state.spinning && !isLocked;
            const isWinner = hasWins && winSet.has(idx);
            const meta = names[sym];

            return (
              <div
                key={idx}
                className={`relative rounded flex flex-col items-center justify-center overflow-hidden border transition-all ${
                  isWinner
                    ? isGrand
                      ? isP1
                        ? 'bg-[#fef3c7] border-[#fbbf24] scale-[1.03] shadow-[0_0_14px_rgba(251,191,36,0.85)] z-10'
                        : 'bg-[#ccfbf1] border-[#5eead4] scale-[1.03] shadow-[0_0_14px_rgba(94,234,212,0.85)] z-10'
                      : winRarity === 'rare' || winRarity === 'bonus'
                        ? isP1
                          ? 'bg-[#faeac0] border-[#f59e0b] shadow-[0_0_10px_rgba(245,158,11,0.65)] z-10'
                          : 'bg-[#cef5ee] border-[#2dd4bf] shadow-[0_0_10px_rgba(45,212,191,0.65)] z-10'
                        : isP1
                          ? 'bg-[#f6e8c3] border-[#d9a441] z-10'
                          : 'bg-[#c5ede6] border-[#2dd4bf] z-10'
                    : hasWins
                      ? isP1
                        ? 'bg-[#bdb39d] border-[#6e6450] opacity-45'
                        : 'bg-[#2a3838] border-[#1f2c2c] opacity-45'
                      : isP1
                        ? 'bg-[#e8dfc8] border-[#9d8862]'
                        : 'bg-[#212c2c] border-[#39504e]'
                }`}
              >
                <div
                  key={`${idx}-${state.colBounceSeq[col]}-${isSpinningCell ? 's' : 'l'}`}
                  className={`flex flex-col items-center justify-center ${
                    isSpinningCell
                      ? 'blur-[1px] scale-90 opacity-85'
                      : state.colBounceSeq[col] > 0
                        ? 'animate-reel-bounce'
                        : ''
                  }`}
                >
                  <UnitIcon symbol={sym} team={state.team} className={iconSizeClass} />
                  <span
                    className={`${compact ? 'text-[7.5px]' : 'text-[8px] md:text-[9px]'} font-bold leading-none whitespace-nowrap ${
                      isWinner
                        ? isP1 ? 'text-[#78350f]' : 'text-[#115e59]'
                        : isP1 ? 'text-[#292524]' : 'text-[#d5e4e2]'
                    }`}
                  >
                    {meta.shortName}
                  </span>
                </div>
              </div>
            );
          })}

          {hasWins && (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
              aria-hidden="true"
            >
              {state.winningLines.map((line, i) => {
                const [a, , c] = line.cells;
                const [x1, y1] = CELL_CENTERS[a];
                const [x2, y2] = CELL_CENTERS[c];
                return (
                  <g key={i}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={payStrokeOuter} strokeWidth="4.2" strokeLinecap="round" opacity="0.75" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={payStrokeInner} strokeWidth="2" strokeLinecap="round" />
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>

      {/* Right: Relic Controls & Turret Status */}
      <div className="flex-1 min-w-0 h-full flex flex-col justify-between py-0.5">
        <div className={`flex items-center justify-between gap-1.5 ${compact ? 'text-[10px]' : 'text-[10px] md:text-[11px]'} leading-none`}>
          <span className={`font-bold whitespace-nowrap ${titleColor}`} style={{ fontFamily: 'var(--font-display)' }}>
            {isP1 ? '圣冠同盟' : state.isAi ? '深渊密教 · 电脑' : '深渊密教'}
          </span>
          <span className="text-[#c9bfa8] font-mono tabular-nums truncate">
            {state.turretName} · {state.unitCount}/{MAX_UNITS_PER_TEAM}
          </span>
        </div>

        <div className={`${compact ? 'h-3.5' : 'h-4 md:h-5'} flex items-center overflow-hidden`}>
          {outcome ? (
            <span
              key={outcome.id}
              className={`${compact ? 'text-[10px]' : 'text-[11px] md:text-xs'} font-medium truncate animate-result-pop ${
                outcome.won
                  ? outcome.winningLines.length >= 2
                    ? 'text-amber-300 font-bold'
                    : isP1 ? 'text-[#fde68a] font-bold' : 'text-[#5eead4] font-bold'
                  : 'text-[#8e97a3]'
              }`}
            >
              {outcome.headline}
            </span>
          ) : (
            <span className="h-3" aria-hidden="true" />
          )}
        </div>

        <button
          type="button"
          onClick={onSpin}
          disabled={!canSpin}
          className={`w-full ${spinHeightClass} rounded-lg border flex items-center justify-between gap-1.5 font-bold whitespace-nowrap transition-transform duration-100 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            canSpin
              ? `${accentBtn} shadow-md`
              : state.spinning
                ? 'bg-[#232a34] text-amber-300 border-amber-500/40'
                : 'bg-[#1f262f] text-[#6d7682] border-white/5'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <RotateCw className={`${compact ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5 md:w-4 md:h-4'} shrink-0 ${state.spinning ? 'animate-spin' : ''}`} />
            <span>{state.spinning ? '召唤中' : state.isAi ? '敌军转盘' : '转动转盘'}</span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] md:text-xs tabular-nums">
            <span className={canSpin ? 'text-amber-200' : ''}>{state.spinCost}金</span>
            {!state.isAi && (
              <kbd className="hidden lg:inline-block px-1.5 py-0.5 rounded bg-black/30 text-[10px] font-sans">
                {keys.spin}
              </kbd>
            )}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-1.5 md:gap-2">
          <button
            type="button"
            onClick={onUpgrade}
            disabled={!canUpgrade}
            className={`${subHeightClass} rounded-lg flex items-center justify-between gap-1 font-medium whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              canUpgrade
                ? isP1
                  ? 'bg-[#263142] hover:bg-[#314056] text-[#fde68a] border border-[#d9a441]/55'
                  : 'bg-[#1d3332] hover:bg-[#254240] text-[#5eead4] border border-[#2dd4bf]/50'
                : 'bg-[#1d232b] text-[#6d7682] border border-white/5'
            }`}
          >
            <span className="flex items-center gap-1 min-w-0 truncate">
              <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{isMaxLv ? '满级' : `Lv.${state.wheelLevel + 1}`}</span>
            </span>
            <span className="font-mono text-[10px] md:text-[11px] tabular-nums shrink-0 flex items-center gap-1">
              {!isMaxLv && state.upgradeCost !== null && <span>{state.upgradeCost}</span>}
              {!state.isAi && !isMaxLv && (
                <kbd className="hidden lg:inline-block px-1 py-0.5 rounded bg-black/30 text-[10px] font-sans text-[#c9bfa8]">
                  {keys.upgrade}
                </kbd>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={onCannon}
            disabled={!canCannon}
            className={`relative overflow-hidden ${subHeightClass} rounded-lg flex items-center justify-between gap-1 font-medium whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              canCannon
                ? isP1
                  ? 'bg-amber-500 hover:bg-amber-400 text-[#1a1610] font-bold animate-cannon-ready'
                  : 'bg-teal-400 hover:bg-teal-300 text-[#0c1a19] font-bold animate-cannon-ready'
                : 'bg-[#1d232b] text-[#95a0ac] border border-white/5'
            }`}
          >
            {!cannonReady && (
              <div
                className={`absolute inset-y-0 left-0 pointer-events-none transition-transform duration-150 origin-left ${
                  isP1 ? 'bg-amber-500/20' : 'bg-teal-400/20'
                }`}
                style={{ transform: `scaleX(${state.cannonCharge / 100})`, width: '100%' }}
              />
            )}
            <span className="relative flex items-center gap-1 min-w-0 truncate">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{cannonReady ? '齐射' : '蓄能'}</span>
            </span>
            <span className="relative font-mono text-[10px] md:text-[11px] tabular-nums shrink-0 flex items-center gap-1">
              <span>{cannonReady ? '开火' : `${state.cannonCharge}%`}</span>
              {!state.isAi && (
                <kbd className={`hidden lg:inline-block px-1 py-0.5 rounded text-[10px] font-sans ${canCannon ? 'bg-black/20' : 'bg-black/30 text-[#c9bfa8]'}`}>
                  {keys.cannon}
                </kbd>
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
