export type Team = 'p1' | 'p2';
export type GameMode = 'pvp' | 'ai';
export type AiDifficulty = 'easy' | 'normal' | 'hard';
export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type UnitKind =
  | 'shield'
  | 'archer'
  | 'knight'
  | 'mortar'
  | 'cavalry'
  | 'golem';

export type ReelSymbol = UnitKind | 'coin';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'bonus';

export type BuffKind = 'attack' | 'defense' | 'support';

export interface UnitSpec {
  kind: UnitKind;
  name: string;
  shortName: string;
  rarity: Rarity;
  hp: number;
  atk: number;
  range: number;
  speed: number;
  attackCooldown: number;
  windup: number;
  radius: number;
  height: number;
  splashRadius?: number;
  knockback: number;
  chargeBonus?: number;
  bounty: number;
}

export interface WinningLine {
  cells: [number, number, number];
  symbol: ReelSymbol;
  kind: 'row' | 'col' | 'diag';
}

export interface GridOutcome {
  id: number;
  grid: ReelSymbol[];
  winningLines: WinningLine[];
  winningCells: number[];
  won: boolean;
  highestRarity: Rarity;
  isGrandJackpot: boolean;
  buffsGranted: BuffKind[];
  goldBonus: number;
  healBonus: number;
  summonCount: number;
  headline: string;
}

export interface PlayerHudState {
  team: Team;
  label: string;
  hp: number;
  maxHp: number;
  gold: number;
  incomePerSec: number;
  wheelLevel: number;
  maxWheelLevel: number;
  turretName: string;
  spinCost: number;
  upgradeCost: number | null;
  cannonCharge: number;
  spinning: boolean;
  colLocked: [boolean, boolean, boolean];
  colBounceSeq: [number, number, number];
  gridSymbols: ReelSymbol[];
  winningCells: number[];
  winningLines: WinningLine[];
  lastOutcome: GridOutcome | null;
  unitCount: number;
  spins: number;
  wins: number;
  multiWins: number;
  summoned: number;
  damageDealt: number;
  isAi: boolean;
}

export interface MatchBanner {
  id: number;
  team: Team;
  text: string;
  tier: 'win' | 'multi' | 'jackpot' | 'cannon' | 'upgrade';
  rarity?: Rarity;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  elapsed: number;
  muted: boolean;
  winner: Team | null;
  winReason: string;
  p1: PlayerHudState;
  p2: PlayerHudState;
  banner: MatchBanner | null;
}

export interface Unit {
  id: number;
  team: Team;
  kind: UnitKind;
  x: number;
  y: number;
  vx: number;
  laneOffset: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  atk: number;
  range: number;
  speed: number;
  attackCooldown: number;
  windup: number;
  radius: number;
  height: number;
  splashRadius: number;
  knockback: number;
  chargeBonus: number;
  hasCharged: boolean;
  bounty: number;
  rarity: Rarity;
  buffTier: 0 | 1 | 2;
  buffs: BuffKind[];
  supportTimer: number;
  burnTimer: number;
  burnTickTimer: number;
  burnDmg: number;
  hasteTimer: number;
  state: 'walk' | 'windup' | 'attack' | 'recover';
  stateTimer: number;
  cooldownTimer: number;
  walkPhase: number;
  hitFlash: number;
  hitTilt: number; // physical recoil tilt radians
  shieldFlash: number;
  squashX: number;
  squashY: number;
  attackDealt: boolean;
  spawnAnim: number;
}

export interface Projectile {
  id: number;
  team: Team;
  kind: 'arrow' | 'fireball' | 'bolt' | 'cannon' | 'runic' | 'arcane';
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  dmg: number;
  splashRadius: number;
  knockback: number;
  life: number;
  maxLife: number;
  rotation: number;
  halfFieldLimit?: boolean;
  applyBurn?: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  size: number;
  endSize: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'circle' | 'spark' | 'ring' | 'smoke' | 'confetti' | 'shard';
  rotation: number;
  vRot: number;
}

export interface VisualEffect {
  kind: 'slash' | 'pillar' | 'fissure' | 'ritual' | 'beam' | 'chargeCone' | 'shieldRipple' | 'auraWave';
  team: Team;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  color: string;
  secondaryColor?: string;
  life: number;
  maxLife: number;
  intensity: number; // 1..4 rarity scale
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}
