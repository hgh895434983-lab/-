import type { AiDifficulty, Rarity, ReelSymbol, Team, UnitKind, UnitSpec, WinningLine } from './types';

export const WORLD_W = 1440;
export const WORLD_H = 540;
export const MID_X = WORLD_W * 0.5;
export const GROUND_Y = 432;
export const P1_CASTLE_X = 114;
export const P2_CASTLE_X = WORLD_W - 114;
export const P1_SPAWN_X = 182;
export const P2_SPAWN_X = WORLD_W - 182;
export const CASTLE_MAX_HP = 1600;
export const CASTLE_HIT_RADIUS = 60;
export const MAX_UNITS_PER_TEAM = 28;
export const START_GOLD = 95;
export const MAX_WHEEL_LEVEL = 4;

export const COL_STOP_TIMES: [number, number, number] = [0.28, 0.48, 0.68];

export const GRID_PAYLINES: Array<{ cells: [number, number, number]; kind: WinningLine['kind'] }> = [
  { cells: [0, 1, 2], kind: 'row' },
  { cells: [3, 4, 5], kind: 'row' },
  { cells: [6, 7, 8], kind: 'row' },
  { cells: [0, 3, 6], kind: 'col' },
  { cells: [1, 4, 7], kind: 'col' },
  { cells: [2, 5, 8], kind: 'col' },
  { cells: [0, 4, 8], kind: 'diag' },
  { cells: [2, 4, 6], kind: 'diag' },
];

export const UNIT_SPECS: Record<UnitKind, UnitSpec> = {
  shield: {
    kind: 'shield',
    name: '誓卫',
    shortName: '誓卫',
    rarity: 'common',
    hp: 132,
    atk: 16,
    range: 36,
    speed: 62,
    attackCooldown: 1.0,
    windup: 0.22,
    radius: 15,
    height: 46,
    knockback: 24,
    bounty: 11,
  },
  archer: {
    kind: 'archer',
    name: '游侠',
    shortName: '游侠',
    rarity: 'common',
    hp: 74,
    atk: 20,
    range: 252,
    speed: 65,
    attackCooldown: 1.12,
    windup: 0.26,
    radius: 14,
    height: 44,
    knockback: 12,
    bounty: 13,
  },
  knight: {
    kind: 'knight',
    name: '重骑卫',
    shortName: '重骑',
    rarity: 'uncommon',
    hp: 275,
    atk: 34,
    range: 46,
    speed: 46,
    attackCooldown: 1.28,
    windup: 0.32,
    radius: 21,
    height: 58,
    splashRadius: 36,
    knockback: 54,
    bounty: 22,
  },
  mortar: {
    kind: 'mortar',
    name: '星术师',
    shortName: '术师',
    rarity: 'uncommon',
    hp: 96,
    atk: 46,
    range: 298,
    speed: 42,
    attackCooldown: 2.0,
    windup: 0.38,
    radius: 18,
    height: 52,
    splashRadius: 72,
    knockback: 62,
    bounty: 24,
  },
  cavalry: {
    kind: 'cavalry',
    name: '铁骑',
    shortName: '铁骑',
    rarity: 'rare',
    hp: 225,
    atk: 38,
    range: 54,
    speed: 114,
    attackCooldown: 1.08,
    windup: 0.16,
    radius: 25,
    height: 64,
    knockback: 120,
    chargeBonus: 2.6,
    bounty: 28,
  },
  golem: {
    kind: 'golem',
    name: '古神巨像',
    shortName: '巨像',
    rarity: 'epic',
    hp: 540,
    atk: 74,
    range: 62,
    speed: 33,
    attackCooldown: 1.85,
    windup: 0.45,
    radius: 30,
    height: 84,
    splashRadius: 82,
    knockback: 115,
    bounty: 42,
  },
};

export const FACTION_UNIT_NAMES: Record<Team, Record<ReelSymbol, { name: string; shortName: string }>> = {
  p1: {
    shield: { name: '秘银誓卫', shortName: '誓卫' },
    archer: { name: '精灵游侠', shortName: '游侠' },
    knight: { name: '圣光重骑', shortName: '圣骑' },
    mortar: { name: '苍穹巫师', shortName: '巫师' },
    cavalry: { name: '白鬃圣骑', shortName: '白马' },
    golem: { name: '石像守卫', shortName: '石卫' },
    coin: { name: '王冠金币', shortName: '王冠' },
  },
  p2: {
    shield: { name: '深潜鱼人', shortName: '鱼人' },
    archer: { name: '夜魇唤魔', shortName: '唤魔' },
    knight: { name: '黑甲戒灵', shortName: '戒灵' },
    mortar: { name: '星骸祭司', shortName: '祭司' },
    cavalry: { name: '梦魇骨骑', shortName: '骨骑' },
    golem: { name: '星之眷族', shortName: '眷族' },
    coin: { name: '古神印记', shortName: '古印' },
  },
};

export const FACTION_TURRET_NAMES: Record<Team, [string, string, string, string]> = {
  p1: ['橡木巨弩', '铸铁投石炮', '秘银符文炮', '日冕圣塔'],
  p2: ['骨刺弩架', '黑铁瘟疫炮', '深渊双触炮', '古神凝视眼'],
};

export const SYMBOL_META: Record<
  ReelSymbol,
  { name: string; shortName: string; rarity: Rarity; priority: number }
> = {
  shield: { name: '誓卫', shortName: '誓卫', rarity: 'common', priority: 1 },
  archer: { name: '游侠', shortName: '游侠', rarity: 'common', priority: 2 },
  coin: { name: '秘宝', shortName: '秘宝', rarity: 'bonus', priority: 0 },
  knight: { name: '重骑', shortName: '重骑', rarity: 'uncommon', priority: 3 },
  mortar: { name: '术师', shortName: '术师', rarity: 'uncommon', priority: 4 },
  cavalry: { name: '骑兵', shortName: '骑兵', rarity: 'rare', priority: 5 },
  golem: { name: '巨像', shortName: '巨像', rarity: 'epic', priority: 6 },
};

export const ALL_SYMBOLS: ReelSymbol[] = [
  'shield',
  'archer',
  'knight',
  'mortar',
  'cavalry',
  'golem',
  'coin',
];

export const RARITY_COLORS: Record<Rarity, { text: string; bg: string; border: string; label: string }> = {
  common: { text: '#cbd5e1', bg: '#26303d', border: '#475569', label: '凡品' },
  uncommon: { text: '#6ee7b7', bg: '#16352f', border: '#10b981', label: '精良' },
  rare: { text: '#7dd3fc', bg: '#162f47', border: '#38bdf8', label: '传说' },
  epic: { text: '#fcd34d', bg: '#3f2c12', border: '#f59e0b', label: '神话' },
  bonus: { text: '#fde68a', bg: '#3b2e13', border: '#eab308', label: '圣遗' },
};

export const RARITY_RANK: Record<Rarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  bonus: 3,
  epic: 4,
};

export const BUFF_META: Record<'attack' | 'defense' | 'support', { label: string; color: string; short: string }> = {
  attack: { label: '强袭', color: '#f97316', short: '攻' },
  defense: { label: '护盾', color: '#38bdf8', short: '盾' },
  support: { label: '祈福', color: '#34d399', short: '辅' },
};

export interface WheelLevelConfig {
  level: number;
  turretName: string;
  turretDmg: number;
  turretCooldown: number;
  turretSplash: number;
  barrageCount: number;
  barrageDmg: number;
  spinCost: number;
  upgradeCost: number | null;
  incomePerSec: number;
  matchAssistChance: number;
  weights: Record<ReelSymbol, number>;
}

export const WHEEL_LEVELS: WheelLevelConfig[] = [
  {
    level: 1,
    turretName: 'Ⅰ阶哨塔',
    turretDmg: 30,
    turretCooldown: 2.1,
    turretSplash: 0,
    barrageCount: 3,
    barrageDmg: 82,
    spinCost: 22,
    upgradeCost: 100,
    incomePerSec: 17,
    matchAssistChance: 0.44,
    weights: { shield: 28, archer: 25, coin: 15, knight: 16, mortar: 9, cavalry: 5, golem: 2 },
  },
  {
    level: 2,
    turretName: 'Ⅱ阶攻城炮',
    turretDmg: 48,
    turretCooldown: 1.85,
    turretSplash: 46,
    barrageCount: 4,
    barrageDmg: 105,
    spinCost: 30,
    upgradeCost: 175,
    incomePerSec: 23,
    matchAssistChance: 0.49,
    weights: { shield: 20, archer: 20, coin: 14, knight: 21, mortar: 13, cavalry: 8, golem: 4 },
  },
  {
    level: 3,
    turretName: 'Ⅲ阶符文炮',
    turretDmg: 66,
    turretCooldown: 1.55,
    turretSplash: 58,
    barrageCount: 5,
    barrageDmg: 125,
    spinCost: 38,
    upgradeCost: 265,
    incomePerSec: 30,
    matchAssistChance: 0.54,
    weights: { shield: 14, archer: 15, coin: 13, knight: 22, mortar: 16, cavalry: 13, golem: 7 },
  },
  {
    level: 4,
    turretName: 'Ⅳ阶古神塔',
    turretDmg: 92,
    turretCooldown: 1.32,
    turretSplash: 78,
    barrageCount: 6,
    barrageDmg: 152,
    spinCost: 48,
    upgradeCost: null,
    incomePerSec: 39,
    matchAssistChance: 0.59,
    weights: { shield: 9, archer: 11, coin: 12, knight: 21, mortar: 18, cavalry: 16, golem: 13 },
  },
];

export const AI_TUNING: Record<
  AiDifficulty,
  { label: string; thinkMin: number; thinkMax: number; upgradeChance: number }
> = {
  easy: { label: '侍从', thinkMin: 1.05, thinkMax: 1.85, upgradeChance: 0.3 },
  normal: { label: '领主', thinkMin: 0.58, thinkMax: 1.15, upgradeChance: 0.58 },
  hard: { label: '旧日支配者', thinkMin: 0.25, thinkMax: 0.55, upgradeChance: 0.85 },
};

export const TEAM_PALETTE = {
  p1: {
    name: '圣冠同盟',
    short: '圣冠',
    primary: '#2b4d82',
    light: '#93c5fd',
    dark: '#172542',
    trim: '#d9a441',
    cape: '#1e3a6e',
    skin: '#ecd0b4',
    metal: '#cbd5e1',
    magic: '#fcd34d',
    rim: '#fde68a',
  },
  p2: {
    name: '深渊密教',
    short: '密教',
    primary: '#5e2331',
    light: '#5eead4',
    dark: '#1f1924',
    trim: '#4d7c74',
    cape: '#3b1522',
    skin: '#55756b',
    metal: '#3f4749',
    magic: '#2dd4bf',
    rim: '#5eead4',
  },
} as const;
