import { SoundEngine } from './audio';
import {
  AI_TUNING,
  ALL_SYMBOLS,
  BUFF_META,
  CASTLE_HIT_RADIUS,
  CASTLE_MAX_HP,
  COL_STOP_TIMES,
  FACTION_TURRET_NAMES,
  FACTION_UNIT_NAMES,
  GRID_PAYLINES,
  GROUND_Y,
  MAX_UNITS_PER_TEAM,
  MAX_WHEEL_LEVEL,
  MID_X,
  P1_CASTLE_X,
  P1_SPAWN_X,
  P2_CASTLE_X,
  P2_SPAWN_X,
  RARITY_RANK,
  START_GOLD,
  TEAM_PALETTE,
  UNIT_SPECS,
  WHEEL_LEVELS,
  WORLD_W,
} from './constants';
import { renderBattlefield } from './renderer';
import type {
  AiDifficulty,
  BuffKind,
  FloatingText,
  GameMode,
  GamePhase,
  GridOutcome,
  HudSnapshot,
  MatchBanner,
  Particle,
  PlayerHudState,
  Projectile,
  Rarity,
  ReelSymbol,
  Team,
  Unit,
  UnitKind,
  VisualEffect,
  WinningLine,
} from './types';

interface InternalPlayer {
  team: Team;
  hp: number;
  gold: number;
  wheelLevel: number;
  cannonCharge: number;
  cannonRecoil: number;
  turretTimer: number;
  turretAlert: number;
  cannonBarrageLeft: number;
  cannonBarrageTimer: number;
  hitFlash: number;
  spinning: boolean;
  spinTimer: number;
  colLocked: [boolean, boolean, boolean];
  colBounceSeq: [number, number, number];
  gridSymbols: ReelSymbol[];
  pendingGrid: ReelSymbol[];
  winningCells: number[];
  winningLines: WinningLine[];
  reelShuffleTimer: number;
  lastOutcome: GridOutcome | null;
  spins: number;
  wins: number;
  multiWins: number;
  summoned: number;
  damageDealt: number;
  aiTimer: number;
  bufferedSpin: number;
}

const PARTICLE_POOL_SIZE = 380;

const INITIAL_GRID: ReelSymbol[] = [
  'shield', 'archer', 'knight',
  'mortar', 'coin', 'archer',
  'shield', 'cavalry', 'golem',
];

export class BattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private sound = new SoundEngine();

  private bgImage: HTMLImageElement | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitTimer = 0;

  private phase: GamePhase = 'TITLE';
  private mode: GameMode = 'pvp';
  private aiDifficulty: AiDifficulty = 'normal';
  private elapsed = 0;
  private visualTime = 0;
  private winner: Team | null = null;
  private winReason = '';
  private banner: MatchBanner | null = null;
  private bannerTimer = 0;

  private hitstop = 0;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;

  private nextId = 1;
  private outcomeSeq = 1;
  private bannerSeq = 1;

  private p1!: InternalPlayer;
  private p2!: InternalPlayer;
  private units: Unit[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private effects: VisualEffect[] = [];
  private floatingTexts: FloatingText[] = [];

  private canvasW = 1280;
  private canvasH = 540;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    bgImagePath: string
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.onHudUpdate = onHudUpdate;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        size: 4,
        endSize: 0,
        alpha: 1,
        color: '#fff',
        life: 0,
        maxLife: 1,
        kind: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }

    const img = new Image();
    img.src = bgImagePath;
    this.bgImage = img;

    this.resetMatchState('TITLE');
  }

  private createPlayer(team: Team): InternalPlayer {
    return {
      team,
      hp: CASTLE_MAX_HP,
      gold: START_GOLD,
      wheelLevel: 1,
      cannonCharge: 25,
      cannonRecoil: 0,
      turretTimer: 0.9,
      turretAlert: 0,
      cannonBarrageLeft: 0,
      cannonBarrageTimer: 0,
      hitFlash: 0,
      spinning: false,
      spinTimer: 0,
      colLocked: [true, true, true],
      colBounceSeq: [0, 0, 0],
      gridSymbols: [...INITIAL_GRID],
      pendingGrid: [...INITIAL_GRID],
      winningCells: [],
      winningLines: [],
      reelShuffleTimer: 0,
      lastOutcome: null,
      spins: 0,
      wins: 0,
      multiWins: 0,
      summoned: 0,
      damageDealt: 0,
      aiTimer: 0.65,
      bufferedSpin: 0,
    };
  }

  private resetMatchState(nextPhase: GamePhase): void {
    this.phase = nextPhase;
    this.elapsed = 0;
    this.winner = null;
    this.winReason = '';
    this.banner = null;
    this.bannerTimer = 0;
    this.hitstop = 0;
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.p1 = this.createPlayer('p1');
    this.p2 = this.createPlayer('p2');
    this.units = [];
    this.projectiles = [];
    this.effects = [];
    this.floatingTexts = [];
    for (const p of this.particles) p.active = false;

    if (nextPhase === 'TITLE') {
      this.spawnUnit('p1', 'shield', 0);
      this.spawnUnit('p1', 'archer', 0);
      this.spawnUnit('p2', 'shield', 0);
      this.spawnUnit('p2', 'mortar', 0);
    } else if (nextPhase === 'PLAYING') {
      this.spawnUnit('p1', 'shield', 0);
      this.spawnUnit('p2', 'shield', 0);
    }

    this.emitHud();
  }

  public start(): void {
    this.resize();
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvasW = Math.max(320, Math.floor(rect.width));
    this.canvasH = Math.max(200, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.canvasW * dpr);
    this.canvas.height = Math.floor(this.canvasH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.emitHud();
  }

  public setAiDifficulty(diff: AiDifficulty): void {
    this.aiDifficulty = diff;
    this.emitHud();
  }

  public startGame(mode?: GameMode, difficulty?: AiDifficulty): void {
    this.sound.unlock();
    if (mode) this.mode = mode;
    if (difficulty) this.aiDifficulty = difficulty;
    this.resetMatchState('PLAYING');
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.resetMatchState('TITLE');
  }

  public toggleMute(): void {
    this.sound.toggleMute();
    this.emitHud();
  }

  public playTransition(): void {
    this.sound.playMagicTransition();
  }

  public triggerSpin(team: Team, fromUser = true): void {
    if (this.phase !== 'PLAYING') return;
    if (fromUser && team === 'p2' && this.mode === 'ai') return;
    this.sound.unlock();
    const pl = team === 'p1' ? this.p1 : this.p2;
    if (pl.spinning) {
      pl.bufferedSpin = 0.16;
      return;
    }
    const cfg = WHEEL_LEVELS[pl.wheelLevel - 1];
    if (pl.gold < cfg.spinCost) {
      this.sound.playDenied();
      return;
    }
    if (this.countTeamUnits(team) >= MAX_UNITS_PER_TEAM) {
      this.sound.playDenied();
      return;
    }

    pl.gold -= cfg.spinCost;
    pl.spins += 1;
    pl.spinning = true;
    pl.spinTimer = 0;
    pl.colLocked = [false, false, false];
    pl.winningCells = [];
    pl.winningLines = [];
    pl.reelShuffleTimer = 0;
    pl.cannonCharge = Math.min(100, pl.cannonCharge + 7);
    pl.pendingGrid = this.rollNineGrid(cfg.weights, cfg.matchAssistChance);
    this.sound.playSpinStart();
    this.emitHud();
  }

  public triggerUpgrade(team: Team, fromUser = true): void {
    if (this.phase !== 'PLAYING') return;
    if (fromUser && team === 'p2' && this.mode === 'ai') return;
    this.sound.unlock();
    const pl = team === 'p1' ? this.p1 : this.p2;
    if (pl.wheelLevel >= MAX_WHEEL_LEVEL) return;
    const cfg = WHEEL_LEVELS[pl.wheelLevel - 1];
    if (cfg.upgradeCost === null || pl.gold < cfg.upgradeCost) {
      this.sound.playDenied();
      return;
    }
    pl.gold -= cfg.upgradeCost;
    pl.wheelLevel += 1;
    const tName = FACTION_TURRET_NAMES[team][pl.wheelLevel - 1];
    this.sound.playUpgrade();
    this.showBanner(team, `${TEAM_PALETTE[team].short} 塔楼进化 · ${tName}`, 'upgrade');
    const fx = team === 'p1' ? P1_CASTLE_X + 20 : P2_CASTLE_X - 20;
    this.spawnFloatingText(fx, GROUND_Y - 210, `${tName}!`, '#fbbf24', 19);
    this.spawnBurst(fx, GROUND_Y - 155, '#fbbf24', 24, 'confetti');
    this.spawnEffect({
      kind: 'pillar',
      team,
      x: fx,
      y: GROUND_Y,
      radius: 42,
      color: TEAM_PALETTE[team].magic,
      life: 0.72,
      maxLife: 0.72,
      intensity: 2,
    });
    this.emitHud();
  }

  public triggerCannon(team: Team, fromUser = true): void {
    if (this.phase !== 'PLAYING') return;
    if (fromUser && team === 'p2' && this.mode === 'ai') return;
    this.sound.unlock();
    const pl = team === 'p1' ? this.p1 : this.p2;
    const cfg = WHEEL_LEVELS[pl.wheelLevel - 1];
    const tName = FACTION_TURRET_NAMES[team][pl.wheelLevel - 1];
    if (pl.cannonCharge < 100 || pl.cannonBarrageLeft > 0) {
      this.sound.playDenied();
      return;
    }
    pl.cannonCharge = 0;
    pl.cannonBarrageLeft = cfg.barrageCount;
    pl.cannonBarrageTimer = 0;
    this.shakeMag = Math.max(this.shakeMag, 7);
    this.showBanner(team, `${TEAM_PALETTE[team].short} ${tName}齐射`, 'cannon');
    this.emitHud();
  }

  private rollWeightedSymbol(weights: Record<ReelSymbol, number>): ReelSymbol {
    let total = 0;
    for (const s of ALL_SYMBOLS) total += weights[s];
    let r = Math.random() * total;
    for (const s of ALL_SYMBOLS) {
      r -= weights[s];
      if (r <= 0) return s;
    }
    return 'shield';
  }

  private rollNineGrid(
    weights: Record<ReelSymbol, number>,
    matchAssistChance: number
  ): ReelSymbol[] {
    const grid: ReelSymbol[] = Array.from({ length: 9 }, () =>
      this.rollWeightedSymbol(weights)
    );

    if (Math.random() < matchAssistChance) {
      const line = GRID_PAYLINES[Math.floor(Math.random() * GRID_PAYLINES.length)];
      const sym = this.rollWeightedSymbol(weights);
      for (const idx of line.cells) grid[idx] = sym;

      if (Math.random() < 0.16) {
        const line2 = GRID_PAYLINES[Math.floor(Math.random() * GRID_PAYLINES.length)];
        const sym2 = Math.random() < 0.45 ? sym : this.rollWeightedSymbol(weights);
        for (const idx of line2.cells) grid[idx] = sym2;
      }
    }

    return grid;
  }

  private evaluateGrid(grid: ReelSymbol[]): { winningLines: WinningLine[]; winningCells: number[] } {
    const winningLines: WinningLine[] = [];
    const cellSet = new Set<number>();

    for (const line of GRID_PAYLINES) {
      const [a, b, c] = line.cells;
      if (grid[a] === grid[b] && grid[b] === grid[c]) {
        winningLines.push({ cells: line.cells, symbol: grid[a], kind: line.kind });
        cellSet.add(a);
        cellSet.add(b);
        cellSet.add(c);
      }
    }

    return { winningLines, winningCells: Array.from(cellSet) };
  }

  private getSymbolRarity(sym: ReelSymbol): Rarity {
    if (sym === 'coin') return 'bonus';
    return UNIT_SPECS[sym].rarity;
  }

  private resolveBuffsForUnit(kind: UnitKind, isMultiWin: boolean): BuffKind[] {
    if (isMultiWin) {
      // Multi-line grand wins always bestow full trio of buffs!
      return ['attack', 'defense', 'support'];
    }
    const rarity = UNIT_SPECS[kind].rarity;
    if (rarity === 'epic') {
      return ['attack', 'defense', 'support'];
    }
    if (rarity === 'rare') {
      return ['attack', 'support'];
    }
    if (rarity === 'uncommon') {
      return kind === 'knight' ? ['defense'] : ['attack'];
    }
    return [];
  }

  private resolveSpin(pl: InternalPlayer): void {
    const grid = [...pl.pendingGrid];
    const { winningLines, winningCells } = this.evaluateGrid(grid);
    pl.gridSymbols = grid;
    pl.winningLines = winningLines;
    pl.winningCells = winningCells;

    if (winningLines.length === 0) {
      this.sound.playDenied();
      pl.lastOutcome = {
        id: this.outcomeSeq++,
        grid,
        winningLines: [],
        winningCells: [],
        won: false,
        highestRarity: 'common',
        isGrandJackpot: false,
        buffsGranted: [],
        goldBonus: 0,
        healBonus: 0,
        summonCount: 0,
        headline: '未中奖',
      };
      pl.spinning = false;
      this.emitHud();
      return;
    }

    pl.wins += 1;
    const isMulti = winningLines.length >= 2;
    if (isMulti) pl.multiWins += 1;

    let highestRarity: Rarity = 'common';
    let goldBonus = 0;
    let healBonus = 0;
    let summonCount = 0;
    let hasCoinLine = false;
    const names: string[] = [];
    const grantedSet = new Set<BuffKind>();

    for (const line of winningLines) {
      const r = this.getSymbolRarity(line.symbol);
      if (RARITY_RANK[r] > RARITY_RANK[highestRarity]) highestRarity = r;

      if (line.symbol === 'coin') {
        hasCoinLine = true;
        goldBonus += 85;
        healBonus += 120;
        const buffs = this.resolveBuffsForUnit('knight', isMulti);
        buffs.forEach((b) => grantedSet.add(b));
        if (this.countTeamUnits(pl.team) < MAX_UNITS_PER_TEAM) {
          this.spawnUnit(pl.team, 'knight', isMulti ? 2 : 1, summonCount * 16, buffs);
          pl.summoned += 1;
          summonCount += 1;
        }
        names.push('秘宝+85金');
      } else {
        const buffs = this.resolveBuffsForUnit(line.symbol as UnitKind, isMulti);
        buffs.forEach((b) => grantedSet.add(b));
        const buffTier: 1 | 2 = isMulti || r === 'epic' ? 2 : 1;
        if (this.countTeamUnits(pl.team) < MAX_UNITS_PER_TEAM) {
          this.spawnUnit(pl.team, line.symbol as UnitKind, buffTier, summonCount * 18, buffs);
          pl.summoned += 1;
          summonCount += 1;
        }
        names.push(FACTION_UNIT_NAMES[pl.team][line.symbol].shortName);
      }
    }

    const isGrandJackpot = isMulti || highestRarity === 'epic';
    const buffsGranted = Array.from(grantedSet);

    if (goldBonus > 0) {
      pl.gold += goldBonus;
      const fx = pl.team === 'p1' ? P1_SPAWN_X : P2_SPAWN_X;
      this.spawnFloatingText(fx, GROUND_Y - 82, `+${goldBonus}金`, '#fde047', 17);
    }
    if (healBonus > 0) {
      pl.hp = Math.min(CASTLE_MAX_HP, pl.hp + healBonus);
      const cx = pl.team === 'p1' ? P1_CASTLE_X : P2_CASTLE_X;
      this.spawnFloatingText(cx, GROUND_Y - 220, `+${healBonus} HP`, '#6ee7b7', 18);
    }

    // Spawn rarity-scaled celebration VFX!
    this.triggerRarityCelebration(pl.team, highestRarity, isMulti, hasCoinLine, names, buffsGranted);

    const buffTag = buffsGranted.length > 0 ? ` [${buffsGranted.map((b) => BUFF_META[b].short).join('·')}]` : '';
    const headline = isGrandJackpot
      ? `${isMulti ? `${winningLines.length}线神话` : '神话降临'} · ${names.join('+')}${buffTag}`
      : `中奖 · ${names.join('+')}${buffTag}`;

    pl.lastOutcome = {
      id: this.outcomeSeq++,
      grid,
      winningLines,
      winningCells,
      won: true,
      highestRarity,
      isGrandJackpot,
      buffsGranted,
      goldBonus,
      healBonus,
      summonCount,
      headline,
    };

    pl.spinning = false;
    this.emitHud();
  }

  private triggerRarityCelebration(
    team: Team,
    rarity: Rarity,
    isMulti: boolean,
    hasCoin: boolean,
    names: string[],
    buffs: BuffKind[]
  ): void {
    const sx = team === 'p1' ? P1_SPAWN_X : P2_SPAWN_X;
    const pal = TEAM_PALETTE[team];
    const buffStr = buffs.length > 0 ? ` · ${buffs.map((b) => BUFF_META[b].label).join('/')}` : '';

    if (isMulti || rarity === 'epic') {
      // TIER 4 — GRAND HALF-FIELD RITUAL SPECTACLE!
      this.sound.playTripleJackpot();
      this.hitstop = Math.max(this.hitstop, 0.055);
      this.shakeMag = Math.max(this.shakeMag, 12);
      this.effects.push({
        kind: 'ritual',
        team,
        x: team === 'p1' ? MID_X * 0.5 : MID_X * 1.5,
        y: GROUND_Y,
        radius: MID_X * 0.92,
        color: team === 'p1' ? '#fcd34d' : '#2dd4bf',
        secondaryColor: team === 'p1' ? '#f97316' : '#8b5cf6',
        life: 2.0,
        maxLife: 2.0,
        intensity: 4,
      });
      // Triple ascending sky pillars across own half-field!
      const xs = team === 'p1' ? [220, 410, 585] : [WORLD_W - 220, WORLD_W - 410, WORLD_W - 585];
      for (const px of xs) {
        this.spawnEffect({
          kind: 'pillar',
          team,
          x: px,
          y: GROUND_Y,
          radius: 56,
          color: team === 'p1' ? '#fde68a' : '#5eead4',
          secondaryColor: pal.primary,
          life: 1.25,
          maxLife: 1.25,
          intensity: 4,
        });
      }
      this.spawnBurst(sx, GROUND_Y - 50, team === 'p1' ? '#fde68a' : '#5eead4', 44, 'confetti');
      this.spawnBurst(sx, GROUND_Y - 30, pal.magic, 32, 'spark');
      this.showBanner(
        team,
        `${pal.short} 神话降临 · ${names.join('+')}${buffStr}`,
        'jackpot',
        'epic'
      );
      this.spawnFloatingText(sx + (team === 'p1' ? 50 : -50), GROUND_Y - 125, '神话降临!', team === 'p1' ? '#fde047' : '#5eead4', 24);
    } else if (rarity === 'rare' || rarity === 'bonus' || hasCoin) {
      // TIER 3 — Skyward pillar + double rune ring
      this.sound.playCoinBonus();
      this.shakeMag = Math.max(this.shakeMag, 6.5);
      this.spawnEffect({
        kind: 'pillar',
        team,
        x: sx,
        y: GROUND_Y,
        radius: 48,
        color: team === 'p1' ? '#fde68a' : '#5eead4',
        secondaryColor: '#38bdf8',
        life: 0.95,
        maxLife: 0.95,
        intensity: 3,
      });
      this.spawnEffect({
        kind: 'auraWave',
        team,
        x: sx,
        y: GROUND_Y,
        radius: 130,
        color: team === 'p1' ? '#fbbf24' : '#2dd4bf',
        life: 0.72,
        maxLife: 0.72,
        intensity: 3,
      });
      this.spawnBurst(sx, GROUND_Y - 32, team === 'p1' ? '#fde68a' : '#5eead4', 24, 'spark');
      this.showBanner(team, `${pal.short} 传说召唤 · ${names.join('+')}${buffStr}`, 'multi', rarity);
    } else if (rarity === 'uncommon') {
      // TIER 2 — Vertical glow ring & spark burst
      this.sound.playPairChime();
      this.shakeMag = Math.max(this.shakeMag, 3);
      this.spawnEffect({
        kind: 'pillar',
        team,
        x: sx,
        y: GROUND_Y,
        radius: 32,
        color: pal.magic,
        life: 0.62,
        maxLife: 0.62,
        intensity: 2,
      });
      this.spawnBurst(sx, GROUND_Y - 26, pal.magic, 15, 'spark');
      this.showBanner(team, `${pal.short} 精良召唤 · ${names[0]}${buffStr}`, 'win', 'uncommon');
    } else {
      // TIER 1 — Crisp common rune flash
      this.sound.playPairChime();
      this.spawnBurst(sx, GROUND_Y - 24, pal.light, 9, 'spark');
      this.showBanner(team, `${pal.short} 召唤 ${names[0]}`, 'win', 'common');
    }
  }

  private spawnUnit(
    team: Team,
    kind: UnitKind,
    buffTier: 0 | 1 | 2,
    staggerX = 0,
    extraBuffs?: BuffKind[]
  ): void {
    const spec = UNIT_SPECS[kind];
    const buffs = extraBuffs ?? this.resolveBuffsForUnit(kind, buffTier === 2);
    const hasAtk = buffs.includes('attack');
    const hasDef = buffs.includes('defense');
    const hasSup = buffs.includes('support');

    const baseMult = buffTier === 2 ? 1.32 : buffTier === 1 ? 1.12 : 1;
    const atkMult = baseMult * (hasAtk ? 1.24 : 1);
    const baseX = team === 'p1' ? P1_SPAWN_X - staggerX * 0.45 : P2_SPAWN_X + staggerX * 0.45;
    const maxHp = Math.round(spec.hp * baseMult);
    const maxShield = hasDef ? Math.round(maxHp * (spec.rarity === 'epic' ? 0.5 : 0.36)) : 0;

    this.units.push({
      id: this.nextId++,
      team,
      kind,
      x: baseX,
      y: GROUND_Y,
      vx: 0,
      laneOffset: (Math.random() - 0.5) * 26,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      atk: Math.round(spec.atk * atkMult),
      range: spec.range,
      speed: spec.speed * (hasSup ? 1.12 : 1) * (0.95 + Math.random() * 0.1),
      attackCooldown: spec.attackCooldown * (hasAtk ? 0.86 : 1),
      windup: spec.windup,
      radius: spec.radius,
      height: spec.height,
      splashRadius: spec.splashRadius || 0,
      knockback: spec.knockback,
      chargeBonus: spec.chargeBonus || 1,
      hasCharged: false,
      bounty: spec.bounty,
      rarity: spec.rarity,
      buffTier,
      buffs,
      supportTimer: 1.4,
      burnTimer: 0,
      burnTickTimer: 0,
      burnDmg: 0,
      hasteTimer: 0,
      state: 'walk',
      stateTimer: 0,
      cooldownTimer: 0.25,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      hitTilt: 0,
      shieldFlash: 0,
      squashX: 1,
      squashY: 1,
      attackDealt: false,
      spawnAnim: 1,
    });
  }

  private countTeamUnits(team: Team): number {
    let n = 0;
    for (const u of this.units) if (u.team === team) n++;
    return n;
  }

  private isInsideOwnHalf(team: Team, x: number): boolean {
    return team === 'p1' ? x <= MID_X : x >= MID_X;
  }

  private showBanner(
    team: Team,
    text: string,
    tier: MatchBanner['tier'],
    rarity?: Rarity
  ): void {
    this.banner = { id: this.bannerSeq++, team, text, tier, rarity };
    this.bannerTimer = rarity === 'epic' || tier === 'jackpot' ? 2.2 : 1.65;
  }

  private spawnEffect(fx: VisualEffect): void {
    this.effects.push(fx);
  }

  private update(dt: number): void {
    this.visualTime += dt;

    if (this.shakeMag > 0.1) {
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeMag *= Math.pow(0.001, dt);
    } else {
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.phase === 'PAUSED' || this.phase === 'GAME_OVER') {
      this.updateParticles(dt * 0.35);
      this.updateEffects(dt * 0.4);
      return;
    }

    if (this.phase === 'TITLE') {
      this.updateUnits(dt, true);
      this.updateProjectiles(dt, true);
      this.updateParticles(dt);
      this.updateEffects(dt);
      this.updateFloatingTexts(dt);
      if (this.units.length < 4 && Math.random() < dt * 0.9) {
        this.spawnUnit(
          Math.random() < 0.5 ? 'p1' : 'p2',
          Math.random() < 0.6 ? 'shield' : Math.random() < 0.5 ? 'archer' : 'mortar',
          0
        );
      }
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    this.elapsed += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = null;
    }

    this.updatePlayer(this.p1, dt);
    this.updatePlayer(this.p2, dt);

    if (this.mode === 'ai') this.updateAi(dt);

    this.updateUnits(dt, false);
    this.updateProjectiles(dt, false);
    this.updateParticles(dt);
    this.updateEffects(dt);
    this.updateFloatingTexts(dt);

    if (this.p1.hp <= 0 || this.p2.hp <= 0) {
      if (this.p1.hp <= 0 && this.p2.hp <= 0) {
        this.winner = this.p1.damageDealt >= this.p2.damageDealt ? 'p1' : 'p2';
      } else {
        this.winner = this.p1.hp <= 0 ? 'p2' : 'p1';
      }
      this.winReason = '敌方堡垒已被摧毁';
      this.phase = 'GAME_OVER';
      this.sound.playVictory();
      const loseX = this.winner === 'p1' ? P2_CASTLE_X : P1_CASTLE_X;
      this.spawnBurst(loseX, GROUND_Y - 120, '#f59e0b', 46, 'confetti');
      this.spawnBurst(loseX, GROUND_Y - 80, '#ef4444', 28, 'smoke');
      this.shakeMag = 14;
      this.emitHud();
      return;
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.065) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(pl: InternalPlayer, dt: number): void {
    const cfg = WHEEL_LEVELS[pl.wheelLevel - 1];
    pl.gold += cfg.incomePerSec * dt;
    pl.cannonCharge = Math.min(100, pl.cannonCharge + 2.5 * dt);

    if (pl.cannonRecoil > 0) pl.cannonRecoil = Math.max(0, pl.cannonRecoil - dt * 3.8);
    if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt * 5);

    const enemiesInHalf = this.units.filter(
      (u) => u.team !== pl.team && u.hp > 0 && this.isInsideOwnHalf(pl.team, u.x)
    );
    const targetAlert = enemiesInHalf.length > 0 ? 1 : 0;
    pl.turretAlert += (targetAlert - pl.turretAlert) * Math.min(1, dt * 6);

    if (pl.turretTimer > 0) pl.turretTimer -= dt;
    if (enemiesInHalf.length > 0 && pl.turretTimer <= 0 && pl.cannonBarrageLeft === 0) {
      const castleX = pl.team === 'p1' ? P1_CASTLE_X : P2_CASTLE_X;
      enemiesInHalf.sort((a, b) => Math.abs(a.x - castleX) - Math.abs(b.x - castleX));
      this.fireTurretShot(pl, enemiesInHalf[0].x, false);
      pl.turretTimer = cfg.turretCooldown;
    }

    if (pl.cannonBarrageLeft > 0) {
      pl.cannonBarrageTimer -= dt;
      if (pl.cannonBarrageTimer <= 0) {
        let targetX =
          pl.team === 'p1'
            ? P1_CASTLE_X + 120 + Math.random() * (MID_X - P1_CASTLE_X - 150)
            : MID_X + 30 + Math.random() * (P2_CASTLE_X - MID_X - 150);

        if (enemiesInHalf.length > 0) {
          const pick = enemiesInHalf[Math.floor(Math.random() * enemiesInHalf.length)];
          targetX = pick.x + (Math.random() - 0.5) * 32;
        }
        targetX =
          pl.team === 'p1'
            ? Math.min(MID_X - 14, Math.max(P1_CASTLE_X + 75, targetX))
            : Math.max(MID_X + 14, Math.min(P2_CASTLE_X - 75, targetX));

        this.fireTurretShot(pl, targetX, true);
        pl.cannonBarrageLeft -= 1;
        pl.cannonBarrageTimer = 0.22;
      }
    }

    if (pl.spinning) {
      pl.spinTimer += dt;
      pl.reelShuffleTimer += dt;
      if (pl.reelShuffleTimer >= 0.055) {
        pl.reelShuffleTimer = 0;
        for (let col = 0; col < 3; col++) {
          if (!pl.colLocked[col]) {
            for (let row = 0; row < 3; row++) {
              const idx = row * 3 + col;
              pl.gridSymbols[idx] = ALL_SYMBOLS[Math.floor(Math.random() * ALL_SYMBOLS.length)];
            }
          }
        }
      }
      for (let col = 0; col < 3; col++) {
        if (!pl.colLocked[col] && pl.spinTimer >= COL_STOP_TIMES[col]) {
          pl.colLocked[col] = true;
          for (let row = 0; row < 3; row++) {
            const idx = row * 3 + col;
            pl.gridSymbols[idx] = pl.pendingGrid[idx];
          }
          pl.colBounceSeq[col] += 1;
          this.sound.playReelStop(col);
          this.emitHud();
        }
      }
      if (pl.colLocked[0] && pl.colLocked[1] && pl.colLocked[2]) {
        this.resolveSpin(pl);
      }
    } else if (pl.bufferedSpin > 0) {
      pl.bufferedSpin = Math.max(0, pl.bufferedSpin - dt);
      if (pl.gold >= cfg.spinCost && this.countTeamUnits(pl.team) < MAX_UNITS_PER_TEAM) {
        pl.bufferedSpin = 0;
        this.triggerSpin(pl.team, false);
      }
    }
  }

  private fireTurretShot(pl: InternalPlayer, rawTargetX: number, isBarrage: boolean): void {
    const team = pl.team;
    const cfg = WHEEL_LEVELS[pl.wheelLevel - 1];
    const dir = team === 'p1' ? 1 : -1;
    pl.cannonRecoil = 1;

    const targetX =
      team === 'p1'
        ? Math.min(MID_X - 8, Math.max(P1_CASTLE_X + 70, rawTargetX))
        : Math.max(MID_X + 8, Math.min(P2_CASTLE_X - 70, rawTargetX));

    const startX = team === 'p1' ? P1_CASTLE_X + 54 : P2_CASTLE_X - 54;
    const startY = GROUND_Y - (198 + pl.wheelLevel * 5);

    const dmg = isBarrage ? cfg.barrageDmg : cfg.turretDmg;
    const splash = isBarrage ? Math.max(76, cfg.turretSplash + 24) : cfg.turretSplash;

    // Lv.4 Turret fires an instant blazing Solar Lance / Void Disintegration Beam strictly in own half!
    if (pl.wheelLevel === 4) {
      this.spawnEffect({
        kind: 'beam',
        team,
        x: startX,
        y: startY - 34,
        x2: targetX,
        y2: GROUND_Y - 10,
        radius: isBarrage ? 22 : 13,
        color: team === 'p1' ? '#fde68a' : '#5eead4',
        secondaryColor: team === 'p1' ? '#f59e0b' : '#0f766e',
        life: 0.38,
        maxLife: 0.38,
        intensity: isBarrage ? 4 : 3,
      });
      this.spawnEffect({
        kind: 'pillar',
        team,
        x: targetX,
        y: GROUND_Y,
        radius: splash * 0.68,
        color: team === 'p1' ? '#fde68a' : '#5eead4',
        life: 0.45,
        maxLife: 0.45,
        intensity: 3,
      });
      this.sound.playExplosion(true);
      this.shakeMag = Math.max(this.shakeMag, isBarrage ? 6 : 3.5);
      for (const u of this.units) {
        if (u.team === team || u.hp <= 0 || !this.isInsideOwnHalf(team, u.x)) continue;
        const d = Math.abs(u.x - targetX);
        if (d <= splash) {
          this.damageUnit(u, Math.round(dmg * (1 - (d / splash) * 0.25)), (u.x >= targetX ? 1 : -1) * 95, pl, false, 'magic');
        }
      }
      return;
    }

    const projKind: Projectile['kind'] =
      pl.wheelLevel === 1 ? 'bolt' : pl.wheelLevel === 2 ? 'cannon' : 'runic';
    const dist = Math.max(70, Math.abs(targetX - startX));
    const flightT = projKind === 'bolt' ? 0.4 : Math.min(0.66, Math.max(0.32, dist / 620));
    const gravity = projKind === 'bolt' ? 280 : 680;
    const vx = (targetX - startX) / flightT;
    const vy = (GROUND_Y - 12 - startY - 0.5 * gravity * flightT * flightT) / flightT;

    this.projectiles.push({
      id: this.nextId++,
      team,
      kind: projKind,
      x: startX,
      y: startY,
      vx,
      vy,
      gravity,
      dmg,
      splashRadius: splash,
      knockback: isBarrage ? 130 : 48,
      life: 2.0,
      maxLife: 2.0,
      rotation: Math.atan2(vy, vx),
      halfFieldLimit: true,
    });

    if (projKind === 'bolt') this.sound.playArrowShoot();
    else if (isBarrage) this.sound.playCannonFire();
    else this.sound.playMeleeHit(true);

    if (isBarrage) this.shakeMag = Math.max(this.shakeMag, 4.5);
    this.spawnBurst(startX + dir * 6, startY, TEAM_PALETTE[team].magic, isBarrage ? 9 : 5, 'spark');
  }

  private updateAi(dt: number): void {
    const tuning = AI_TUNING[this.aiDifficulty];
    const ai = this.p2;
    ai.aiTimer -= dt;
    if (ai.aiTimer > 0) return;
    ai.aiTimer = tuning.thinkMin + Math.random() * (tuning.thinkMax - tuning.thinkMin);

    const intruders = this.units.filter((u) => u.team === 'p1' && u.x >= MID_X).length;
    if (ai.cannonCharge >= 100 && intruders >= 1) {
      this.triggerCannon('p2', false);
      return;
    }

    const cfg = WHEEL_LEVELS[ai.wheelLevel - 1];
    const shouldUpgrade =
      cfg.upgradeCost !== null &&
      ai.gold >= cfg.upgradeCost &&
      this.countTeamUnits('p2') >= 2 &&
      ai.hp > CASTLE_MAX_HP * 0.4 &&
      Math.random() < tuning.upgradeChance;

    if (shouldUpgrade) {
      this.triggerUpgrade('p2', false);
      return;
    }

    if (!ai.spinning && ai.gold >= cfg.spinCost) {
      this.triggerSpin('p2', false);
    }
  }

  private updateUnits(dt: number, demoMode: boolean): void {
    const survivors: Unit[] = [];

    for (const u of this.units) {
      if (u.hp <= 0) continue;

      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 6);
      if (u.shieldFlash > 0) u.shieldFlash = Math.max(0, u.shieldFlash - dt * 4.5);
      if (u.spawnAnim > 0) u.spawnAnim = Math.max(0, u.spawnAnim - dt * 4);
      if (u.cooldownTimer > 0) u.cooldownTimer = Math.max(0, u.cooldownTimer - dt);
      if (u.hasteTimer > 0) u.hasteTimer = Math.max(0, u.hasteTimer - dt);

      // Smooth hit recoil tilt & squash-stretch spring recovery
      u.hitTilt *= Math.pow(0.002, dt);
      u.squashX += (1 - u.squashX) * Math.min(1, dt * 14);
      u.squashY += (1 - u.squashY) * Math.min(1, dt * 14);

      // Burn / Corrosive DoT from Attack-buffed mages & spells
      if (u.burnTimer > 0) {
        u.burnTimer -= dt;
        u.burnTickTimer -= dt;
        if (u.burnTickTimer <= 0) {
          u.burnTickTimer = 0.55;
          const attacker = u.team === 'p1' ? this.p2 : this.p1;
          this.damageUnit(u, u.burnDmg, 0, attacker, demoMode, 'fire');
          if (u.hp <= 0) continue;
        }
      }

      // Support BUFF periodic ally aura heal & haste pulse!
      if (!demoMode && u.buffs.includes('support')) {
        u.supportTimer -= dt;
        if (u.supportTimer <= 0) {
          u.supportTimer = u.rarity === 'epic' ? 2.6 : 3.2;
          const pulseR = u.rarity === 'epic' ? 145 : 115;
          const healAmt = u.rarity === 'epic' ? 28 : 18;
          this.spawnEffect({
            kind: 'auraWave',
            team: u.team,
            x: u.x,
            y: GROUND_Y,
            radius: pulseR,
            color: u.team === 'p1' ? '#fde68a' : '#34d399',
            life: 0.72,
            maxLife: 0.72,
            intensity: 2,
          });
          for (const ally of this.units) {
            if (ally.team !== u.team || ally.hp <= 0) continue;
            if (Math.abs(ally.x - u.x) <= pulseR) {
              ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              ally.hasteTimer = 2.0;
            }
          }
          this.spawnFloatingText(u.x, u.y - u.height - 16, `+${healAmt}`, '#6ee7b7', 12);
        }
      }

      if (Math.abs(u.vx) > 2) {
        u.x += u.vx * dt;
        u.vx *= Math.pow(0.008, dt);
      } else {
        u.vx = 0;
      }

      const dir = u.team === 'p1' ? 1 : -1;
      const enemyCastleX = u.team === 'p1' ? P2_CASTLE_X : P1_CASTLE_X;

      let target: Unit | null = null;
      let bestDist = Infinity;
      for (const other of this.units) {
        if (other.team === u.team || other.hp <= 0) continue;
        const d = Math.abs(other.x - u.x) - other.radius;
        if (d < bestDist) {
          bestDist = d;
          target = other;
        }
      }

      const castleDist = Math.abs(enemyCastleX - u.x) - CASTLE_HIT_RADIUS;
      const targetInRange = target !== null && bestDist <= u.range;
      const castleInRange = castleDist <= u.range;

      const hasteMult = u.hasteTimer > 0 ? 1.24 : 1;

      if (u.state === 'walk') {
        if ((targetInRange || castleInRange) && u.cooldownTimer <= 0) {
          u.state = 'windup';
          u.stateTimer = 0;
          u.attackDealt = false;
          u.squashX = 0.88;
          u.squashY = 1.12;
        } else if (!targetInRange && !castleInRange) {
          let blockedSpeed = u.speed * hasteMult;
          for (const ally of this.units) {
            if (ally.team !== u.team || ally.id === u.id || ally.hp <= 0) continue;
            const delta = (ally.x - u.x) * dir;
            if (
              delta > 0 &&
              delta < u.radius + ally.radius - 4 &&
              Math.abs(ally.laneOffset - u.laneOffset) < 12
            ) {
              blockedSpeed = Math.min(blockedSpeed, ally.speed * 0.88);
            }
          }
          u.x += dir * blockedSpeed * dt;
          u.walkPhase += dt * (blockedSpeed * 0.16);
        }
      } else if (u.state === 'windup') {
        u.stateTimer += dt;
        if (u.stateTimer >= u.windup) {
          u.state = 'attack';
          u.stateTimer = 0;
          u.squashX = 1.18;
          u.squashY = 0.84;
          if (!u.attackDealt) {
            u.attackDealt = true;
            this.performUnitAttack(
              u,
              target,
              castleInRange && (!targetInRange || castleDist < bestDist),
              enemyCastleX,
              demoMode
            );
          }
        }
      } else if (u.state === 'attack') {
        u.stateTimer += dt;
        if (u.stateTimer >= 0.1) {
          u.state = 'recover';
          u.stateTimer = 0;
        }
      } else if (u.state === 'recover') {
        u.stateTimer += dt;
        if (u.stateTimer >= 0.16) {
          u.state = 'walk';
          u.cooldownTimer = u.attackCooldown / hasteMult;
        }
      }

      u.x = Math.max(P1_CASTLE_X + 24, Math.min(P2_CASTLE_X - 24, u.x));
      survivors.push(u);
    }

    this.units = survivors;
  }

  private performUnitAttack(
    u: Unit,
    target: Unit | null,
    hittingCastle: boolean,
    enemyCastleX: number,
    demoMode: boolean
  ): void {
    const dir = u.team === 'p1' ? 1 : -1;
    const owner = u.team === 'p1' ? this.p1 : this.p2;
    const baseY = u.y + u.laneOffset;

    if (u.kind === 'archer') {
      const tx = hittingCastle ? enemyCastleX : target ? target.x : u.x + dir * 200;
      const ty = hittingCastle
        ? GROUND_Y - 68
        : target
          ? target.y + target.laneOffset - target.height * 0.55
          : GROUND_Y - 30;
      const startY = baseY - 28;
      const dist = Math.max(60, Math.abs(tx - u.x));
      const flightT = Math.min(0.62, Math.max(0.24, dist / 480));
      const gravity = 440;
      const vx = (tx - u.x) / flightT;
      const vy = (ty - startY - 0.5 * gravity * flightT * flightT) / flightT;
      this.projectiles.push({
        id: this.nextId++,
        team: u.team,
        kind: 'arrow',
        x: u.x + dir * 10,
        y: startY,
        vx,
        vy,
        gravity,
        dmg: u.atk,
        splashRadius: 0,
        knockback: u.knockback,
        life: 1.5,
        maxLife: 1.5,
        rotation: 0,
      });
      if (!demoMode) this.sound.playArrowShoot();
      return;
    }

    if (u.kind === 'mortar') {
      const tx = hittingCastle ? enemyCastleX - dir * 18 : target ? target.x : u.x + dir * 240;
      const startY = baseY - 36;
      const flightT = 0.72;
      const gravity = 520;
      const vx = (tx - u.x) / flightT;
      const vy = (GROUND_Y - 14 - startY - 0.5 * gravity * flightT * flightT) / flightT;
      this.projectiles.push({
        id: this.nextId++,
        team: u.team,
        kind: 'fireball',
        x: u.x + dir * 12,
        y: startY,
        vx,
        vy,
        gravity,
        dmg: u.atk,
        splashRadius: u.splashRadius,
        knockback: u.knockback,
        life: 1.7,
        maxLife: 1.7,
        rotation: 0,
        applyBurn: u.buffs.includes('attack'),
      });
      if (!demoMode) this.sound.playMeleeHit(true);
      this.spawnBurst(u.x + dir * 16, startY - 4, u.team === 'p1' ? '#fbbf24' : '#2dd4bf', 8, 'spark');
      return;
    }

    let dmg = u.atk;
    let isCharge = false;
    if (u.kind === 'cavalry' && !u.hasCharged) {
      u.hasCharged = true;
      dmg = Math.round(dmg * u.chargeBonus);
      isCharge = true;
    }

    // Distinct class melee skill VFX!
    if (u.kind === 'shield' || u.kind === 'knight') {
      this.spawnEffect({
        kind: 'slash',
        team: u.team,
        x: u.x + dir * (u.kind === 'knight' ? 32 : 24),
        y: baseY - (u.kind === 'knight' ? 32 : 24),
        radius: u.kind === 'knight' ? 48 : 30,
        color:
          u.team === 'p1'
            ? u.kind === 'knight' ? '#fef08a' : '#f1f5f9'
            : u.kind === 'knight' ? '#5eead4' : '#99f6e4',
        life: 0.24,
        maxLife: 0.24,
        intensity: u.kind === 'knight' ? 3 : 1,
      });
    } else if (isCharge) {
      this.spawnEffect({
        kind: 'chargeCone',
        team: u.team,
        x: u.x + dir * 28,
        y: baseY - 30,
        radius: 68,
        color: u.team === 'p1' ? '#fde68a' : '#5eead4',
        life: 0.34,
        maxLife: 0.34,
        intensity: 3,
      });
    } else if (u.kind === 'golem') {
      this.spawnEffect({
        kind: 'fissure',
        team: u.team,
        x: u.x + dir * 36,
        y: GROUND_Y,
        radius: u.splashRadius,
        color: u.team === 'p1' ? '#fcd34d' : '#2dd4bf',
        life: 0.58,
        maxLife: 0.58,
        intensity: 4,
      });
    }

    const isHeavy = u.kind === 'golem' || u.kind === 'knight' || isCharge;
    if (!demoMode) {
      if (u.kind === 'golem') {
        this.sound.playExplosion(false);
        this.hitstop = Math.max(this.hitstop, 0.036);
        this.shakeMag = Math.max(this.shakeMag, 7);
      } else {
        this.sound.playMeleeHit(isHeavy);
      }
    }

    if (hittingCastle && !demoMode) {
      this.damageCastle(u.team === 'p1' ? 'p2' : 'p1', dmg, u.team);
      this.spawnBurst(enemyCastleX - dir * CASTLE_HIT_RADIUS, GROUND_Y - 44, '#fde68a', isHeavy ? 12 : 5, 'spark');
      if (isCharge) {
        this.spawnFloatingText(enemyCastleX - dir * 48, GROUND_Y - 82, `圣枪冲锋! ${dmg}`, '#fbbf24', 18);
      }
      return;
    }

    if (u.splashRadius > 0) {
      const impactX = target ? target.x : u.x + dir * u.range;
      let hits = 0;
      for (const other of this.units) {
        if (other.team === u.team || other.hp <= 0) continue;
        if (Math.abs(other.x - impactX) <= u.splashRadius) {
          this.damageUnit(other, dmg, dir * u.knockback, owner, demoMode, u.kind === 'golem' ? 'heavy' : 'steel');
          if (u.kind === 'golem' && u.buffs.includes('attack')) {
            other.burnTimer = 2.2;
            other.burnDmg = 8;
          }
          hits++;
        }
      }
      if (hits > 0 && !demoMode && u.kind === 'golem') {
        this.spawnBurst(impactX, GROUND_Y - 12, TEAM_PALETTE[u.team].magic, 16, 'shard');
      }
    } else if (target) {
      this.damageUnit(target, dmg, dir * u.knockback, owner, demoMode, isCharge ? 'heavy' : 'steel');
      if (isCharge && !demoMode) {
        this.spawnFloatingText(target.x, target.y - 68, `破阵 ${dmg}!`, '#fbbf24', 18);
        this.hitstop = Math.max(this.hitstop, 0.036);
        this.shakeMag = Math.max(this.shakeMag, 5.5);
      }
    }
  }

  private damageUnit(
    victim: Unit,
    dmg: number,
    knockVx: number,
    attacker: InternalPlayer,
    demoMode: boolean,
    dmgType: 'steel' | 'fire' | 'magic' | 'heavy' = 'steel'
  ): void {
    // Defense BUFF shield absorbs damage first!
    let remaining = dmg;
    if (victim.shield > 0) {
      const absorbed = Math.min(victim.shield, remaining);
      victim.shield -= absorbed;
      remaining -= absorbed;
      victim.shieldFlash = 1;
      this.spawnEffect({
        kind: 'shieldRipple',
        team: victim.team,
        x: victim.x,
        y: victim.y + victim.laneOffset - victim.height * 0.5,
        radius: victim.radius + 16,
        color: victim.team === 'p1' ? '#93c5fd' : '#5eead4',
        life: 0.25,
        maxLife: 0.25,
        intensity: 2,
      });
    }

    victim.hp -= remaining;
    victim.hitFlash = 1;
    // Physical directional hit recoil tilt!
    const knockSign = knockVx >= 0 ? 1 : -1;
    victim.hitTilt = knockSign * (dmgType === 'heavy' ? -0.34 : -0.18);
    victim.squashX = dmgType === 'heavy' ? 0.78 : 0.88;
    victim.squashY = dmgType === 'heavy' ? 1.22 : 1.12;
    victim.vx += knockVx * (victim.kind === 'golem' ? 0.22 : 1);

    if (!demoMode) {
      attacker.damageDealt += dmg;
      attacker.cannonCharge = Math.min(100, attacker.cannonCharge + 0.9);
      // Material-matched impact sparks (steel vs eldritch ichor vs fire embers)
      const hitColor =
        victim.team === 'p2'
          ? dmgType === 'fire' ? '#fb923c' : '#5eead4'
          : dmgType === 'magic' ? '#fde68a' : '#fef3c7';
      this.spawnBurst(
        victim.x,
        victim.y + victim.laneOffset - victim.height * 0.55,
        hitColor,
        dmgType === 'heavy' ? 9 : 4,
        dmgType === 'heavy' ? 'shard' : 'spark'
      );
    }

    if (victim.hp <= 0) {
      this.spawnBurst(
        victim.x,
        victim.y + victim.laneOffset - 24,
        victim.team === 'p1' ? '#cbd5e1' : '#2dd4bf',
        12,
        'shard'
      );
      if (!demoMode) {
        attacker.gold += victim.bounty;
        attacker.cannonCharge = Math.min(100, attacker.cannonCharge + 3.8);
        this.spawnFloatingText(
          victim.x,
          victim.y + victim.laneOffset - 48,
          `+${victim.bounty}金`,
          '#fde047',
          13
        );
      }
    }
  }

  private damageCastle(targetTeam: Team, dmg: number, attackerTeam: Team): void {
    const victim = targetTeam === 'p1' ? this.p1 : this.p2;
    const attacker = attackerTeam === 'p1' ? this.p1 : this.p2;
    victim.hp = Math.max(0, victim.hp - dmg);
    victim.hitFlash = 1;
    attacker.damageDealt += dmg;
    this.shakeMag = Math.max(this.shakeMag, Math.min(8, dmg * 0.09));
    this.sound.playCastleHit();
    const cx = targetTeam === 'p1' ? P1_CASTLE_X + 32 : P2_CASTLE_X - 32;
    this.spawnFloatingText(cx, GROUND_Y - 110, `-${dmg}`, '#fca5a5', 16);
  }

  private updateProjectiles(dt: number, demoMode: boolean): void {
    const next: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rotation = Math.atan2(p.vy, p.vx);

      if ((p.kind === 'fireball' || p.kind === 'runic') && Math.random() < 0.7) {
        this.spawnBurst(
          p.x,
          p.y,
          p.team === 'p1' ? '#fbbf24' : '#2dd4bf',
          1,
          'spark'
        );
      }

      const attacker = p.team === 'p1' ? this.p1 : this.p2;
      const enemyCastleX = p.team === 'p1' ? P2_CASTLE_X : P1_CASTLE_X;
      const dir = p.team === 'p1' ? 1 : -1;

      if (p.kind === 'arrow' || p.kind === 'bolt') {
        let hit = false;
        for (const u of this.units) {
          if (u.team === p.team || u.hp <= 0) continue;
          if (p.halfFieldLimit && !this.isInsideOwnHalf(p.team, u.x)) continue;
          if (
            Math.abs(p.x - u.x) <= u.radius + 7 &&
            p.y >= u.y + u.laneOffset - u.height &&
            p.y <= u.y + u.laneOffset + 8
          ) {
            this.damageUnit(u, p.dmg, dir * p.knockback, attacker, demoMode, 'steel');
            hit = true;
            break;
          }
        }
        if (
          !hit &&
          !p.halfFieldLimit &&
          Math.abs(p.x - enemyCastleX) <= CASTLE_HIT_RADIUS &&
          p.y >= GROUND_Y - 160
        ) {
          if (!demoMode) this.damageCastle(p.team === 'p1' ? 'p2' : 'p1', p.dmg, p.team);
          hit = true;
        }
        if (p.halfFieldLimit && !this.isInsideOwnHalf(p.team, p.x)) hit = true;
        if (!hit && p.y < GROUND_Y + 20) next.push(p);
      } else {
        const crossedOutOfHalf = p.halfFieldLimit && !this.isInsideOwnHalf(p.team, p.x);
        const hitCastle =
          !p.halfFieldLimit &&
          Math.abs(p.x - enemyCastleX) <= CASTLE_HIT_RADIUS &&
          p.y >= GROUND_Y - 150;

        if (p.y >= GROUND_Y - 4 || hitCastle || crossedOutOfHalf) {
          const impactX = crossedOutOfHalf ? MID_X + (p.team === 'p1' ? -6 : 6) : p.x;
          const isMagic = p.kind === 'runic' || p.kind === 'arcane';
          const isBig = p.kind === 'cannon' || p.kind === 'arcane';

          if (!demoMode) {
            this.sound.playExplosion(isBig);
            this.shakeMag = Math.max(this.shakeMag, isBig ? 6 : 3.5);
          }

          const ringColor = p.team === 'p1'
            ? p.kind === 'fireball' ? '#f59e0b' : '#fde68a'
            : '#2dd4bf';

          // Towering vertical eruption pillar for fireballs & cannon impacts!
          this.spawnEffect({
            kind: 'pillar',
            team: p.team,
            x: impactX,
            y: GROUND_Y,
            radius: Math.max(30, p.splashRadius * 0.56),
            color: ringColor,
            life: 0.42,
            maxLife: 0.42,
            intensity: isBig ? 3 : 2,
          });
          this.spawnBurst(impactX, GROUND_Y - 12, ringColor, isBig ? 18 : 12, 'spark');
          if (!isMagic) {
            this.spawnBurst(impactX, GROUND_Y - 16, '#44403c', isBig ? 12 : 7, 'smoke');
          }

          for (const u of this.units) {
            if (u.team === p.team || u.hp <= 0) continue;
            if (p.halfFieldLimit && !this.isInsideOwnHalf(p.team, u.x)) continue;
            const d = Math.abs(u.x - impactX);
            if (d <= p.splashRadius) {
              const falloff = 1 - (d / p.splashRadius) * 0.35;
              this.damageUnit(
                u,
                Math.round(p.dmg * falloff),
                (u.x >= impactX ? 1 : -1) * p.knockback,
                attacker,
                demoMode,
                isMagic ? 'magic' : 'fire'
              );
              if (p.applyBurn && u.hp > 0) {
                u.burnTimer = 2.6;
                u.burnDmg = 7;
              }
            }
          }
          if (
            !demoMode &&
            !p.halfFieldLimit &&
            Math.abs(enemyCastleX - impactX) <= p.splashRadius + CASTLE_HIT_RADIUS * 0.6
          ) {
            this.damageCastle(p.team === 'p1' ? 'p2' : 'p1', Math.round(p.dmg * 0.7), p.team);
          }
        } else {
          next.push(p);
        }
      }
    }
    this.projectiles = next;
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    kind: Particle['kind']
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = Math.random() * Math.PI * 2;
      const speed = kind === 'smoke' ? 35 + Math.random() * 80 : 95 + Math.random() * 210;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - (kind === 'smoke' ? 68 : kind === 'confetti' ? 160 : 75);
      p.gravity = kind === 'smoke' ? -45 : kind === 'confetti' ? 320 : 440;
      p.size = kind === 'smoke' ? 8 + Math.random() * 10 : kind === 'confetti' ? 7 : kind === 'shard' ? 5 + Math.random() * 4 : 3.5 + Math.random() * 4;
      p.endSize = kind === 'smoke' ? p.size * 2.1 : 0.4;
      p.alpha = kind === 'smoke' ? 0.52 : 0.95;
      p.color = kind === 'confetti' ? ['#fbbf24', '#38bdf8', '#2dd4bf', '#f8fafc'][spawned % 4] : color;
      p.maxLife = kind === 'smoke' ? 0.52 + Math.random() * 0.28 : 0.34 + Math.random() * 0.36;
      p.life = p.maxLife;
      p.kind = kind;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 12;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, size = 15): void {
    if (this.floatingTexts.length > 28) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      vy: -56,
      text,
      color,
      size,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rotation += p.vRot * dt;
    }
  }

  private updateEffects(dt: number): void {
    const alive: VisualEffect[] = [];
    for (const fx of this.effects) {
      fx.life -= dt;
      if (fx.life > 0) alive.push(fx);
    }
    this.effects = alive;
  }

  private updateFloatingTexts(dt: number): void {
    const alive: FloatingText[] = [];
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      if (ft.life <= 0) continue;
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.18, dt);
      alive.push(ft);
    }
    this.floatingTexts = alive;
  }

  private render(): void {
    renderBattlefield(this.ctx, this.canvasW, this.canvasH, {
      time: this.visualTime,
      p1Hp: this.p1.hp,
      p2Hp: this.p2.hp,
      p1CannonRecoil: this.p1.cannonRecoil,
      p2CannonRecoil: this.p2.cannonRecoil,
      p1HitFlash: this.p1.hitFlash,
      p2HitFlash: this.p2.hitFlash,
      p1Level: this.p1.wheelLevel,
      p2Level: this.p2.wheelLevel,
      p1TurretAlert: this.p1.turretAlert,
      p2TurretAlert: this.p2.turretAlert,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      units: this.units,
      projectiles: this.projectiles,
      particles: this.particles,
      effects: this.effects,
      floatingTexts: this.floatingTexts,
      bgImage: this.bgImage,
    });
  }

  private buildPlayerHud(pl: InternalPlayer): PlayerHudState {
    const cfg = WHEEL_LEVELS[pl.wheelLevel - 1];
    return {
      team: pl.team,
      label: TEAM_PALETTE[pl.team].name,
      hp: Math.ceil(pl.hp),
      maxHp: CASTLE_MAX_HP,
      gold: Math.floor(pl.gold),
      incomePerSec: cfg.incomePerSec,
      wheelLevel: pl.wheelLevel,
      maxWheelLevel: MAX_WHEEL_LEVEL,
      turretName: FACTION_TURRET_NAMES[pl.team][pl.wheelLevel - 1],
      spinCost: cfg.spinCost,
      upgradeCost: cfg.upgradeCost,
      cannonCharge: Math.floor(pl.cannonCharge),
      spinning: pl.spinning,
      colLocked: [...pl.colLocked] as [boolean, boolean, boolean],
      colBounceSeq: [...pl.colBounceSeq] as [number, number, number],
      gridSymbols: [...pl.gridSymbols],
      winningCells: [...pl.winningCells],
      winningLines: [...pl.winningLines],
      lastOutcome: pl.lastOutcome,
      unitCount: this.countTeamUnits(pl.team),
      spins: pl.spins,
      wins: pl.wins,
      multiWins: pl.multiWins,
      summoned: pl.summoned,
      damageDealt: Math.round(pl.damageDealt),
      isAi: pl.team === 'p2' && this.mode === 'ai',
    };
  }

  private emitHud(): void {
    this.onHudUpdate({
      phase: this.phase,
      mode: this.mode,
      aiDifficulty: this.aiDifficulty,
      elapsed: this.elapsed,
      muted: this.sound.isMuted(),
      winner: this.winner,
      winReason: this.winReason,
      p1: this.buildPlayerHud(this.p1),
      p2: this.buildPlayerHud(this.p2),
      banner: this.banner,
    });
  }
}
