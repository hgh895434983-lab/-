import {
  BUFF_META,
  CASTLE_MAX_HP,
  GROUND_Y,
  MID_X,
  P1_CASTLE_X,
  P2_CASTLE_X,
  TEAM_PALETTE,
  WORLD_H,
  WORLD_W,
} from './constants';
import type { FloatingText, Particle, Projectile, Team, Unit, VisualEffect } from './types';

export interface RenderState {
  time: number;
  p1Hp: number;
  p2Hp: number;
  p1CannonRecoil: number;
  p2CannonRecoil: number;
  p1HitFlash: number;
  p2HitFlash: number;
  p1Level: number;
  p2Level: number;
  p1TurretAlert: number;
  p2TurretAlert: number;
  shakeX: number;
  shakeY: number;
  units: Unit[];
  projectiles: Projectile[];
  particles: Particle[];
  effects: VisualEffect[];
  floatingTexts: FloatingText[];
  bgImage: HTMLImageElement | null;
}

const OUTLINE = '#0b0a0e';

export function renderBattlefield(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  ctx.save();

  const activeScale = width / WORLD_W;
  const visibleWorldH = height / activeScale;
  const groundOffset = visibleWorldH - WORLD_H;

  const skyGrad = ctx.createLinearGradient(0, 0, WORLD_W * (activeScale || 1), height);
  skyGrad.addColorStop(0, '#1f2938');
  skyGrad.addColorStop(0.5, '#121821');
  skyGrad.addColorStop(1, '#0b1819');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.translate(state.shakeX * activeScale, state.shakeY * activeScale);
  ctx.scale(activeScale, activeScale);

  const bgBottomY = GROUND_Y + 60 + groundOffset;
  if (state.bgImage && state.bgImage.complete && state.bgImage.naturalWidth > 0) {
    const imgAspect = state.bgImage.naturalWidth / state.bgImage.naturalHeight;
    const targetH = Math.max(WORLD_H + groundOffset, WORLD_W / imgAspect);
    const targetW = targetH * imgAspect;
    const offsetX = (WORLD_W - targetW) * 0.5;
    const offsetY = bgBottomY - targetH + 40;
    ctx.drawImage(state.bgImage, offsetX, offsetY, targetW, targetH);
  } else {
    drawFallbackBackdrop(ctx, visibleWorldH);
  }

  ctx.translate(0, groundOffset * 0.88);

  drawAtmosphericLighting(ctx, state.time);

  // Behind-unit GRAND HALF-FIELD JACKPOT RITUAL SPECTACLES!
  for (const fx of state.effects) {
    if (fx.kind === 'ritual') drawHalfFieldRitual(ctx, fx, state.time, groundOffset);
  }

  drawMythicBridge(ctx, state.time, Math.max(200, groundOffset + 240));
  drawHalfFieldZones(ctx, state.p1TurretAlert, state.p2TurretAlert, state.time);
  drawCenterObelisk(ctx, state.time);

  // Ground-layer skill effects (aura waves, fissures, rune pillars base)
  for (const fx of state.effects) {
    if (fx.kind === 'auraWave' || fx.kind === 'fissure') {
      drawSkillEffect(ctx, fx, state.time);
    }
  }

  drawGondorCitadel(
    ctx,
    P1_CASTLE_X,
    GROUND_Y,
    state.p1Hp / CASTLE_MAX_HP,
    state.p1Level,
    state.p1CannonRecoil,
    state.p1HitFlash,
    state.p1TurretAlert,
    state.time
  );
  drawEldritchSpire(
    ctx,
    P2_CASTLE_X,
    GROUND_Y,
    state.p2Hp / CASTLE_MAX_HP,
    state.p2Level,
    state.p2CannonRecoil,
    state.p2HitFlash,
    state.p2TurretAlert,
    state.time
  );

  // Depth-sorted richly textured realistic-proportioned units
  const sortedUnits = [...state.units].sort((a, b) => a.laneOffset - b.laneOffset);
  for (const unit of sortedUnits) {
    drawUnit(ctx, unit, state.time);
  }

  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, state.time);
  }

  // Foreground skill effects (slashes, pillars, beams, charge cones, shield ripples)
  for (const fx of state.effects) {
    if (fx.kind !== 'ritual' && fx.kind !== 'auraWave' && fx.kind !== 'fissure') {
      drawSkillEffect(ctx, fx, state.time);
    }
  }

  drawParticles(ctx, state.particles);
  drawFloatingTexts(ctx, state.floatingTexts);
  drawForegroundMistAndProps(ctx, state.time);

  ctx.restore();
}

function drawFallbackBackdrop(ctx: CanvasRenderingContext2D, viewH: number): void {
  const g = ctx.createLinearGradient(0, 0, WORLD_W, 0);
  g.addColorStop(0, '#443c32');
  g.addColorStop(0.5, '#19202b');
  g.addColorStop(1, '#0f2826');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, viewH);
}

function drawAtmosphericLighting(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save();
  ctx.globalAlpha = 0.065;
  const sunGrad = ctx.createLinearGradient(0, -180, 560, GROUND_Y);
  sunGrad.addColorStop(0, '#fcd34d');
  sunGrad.addColorStop(1, 'rgba(252,211,77,0)');
  ctx.fillStyle = sunGrad;
  for (let i = 0; i < 3; i++) {
    const x = 60 + i * 190 + Math.sin(time * 0.3 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x - 60, -240);
    ctx.lineTo(x + 40, -240);
    ctx.lineTo(x + 250, GROUND_Y + 20);
    ctx.lineTo(x + 60, GROUND_Y + 20);
    ctx.closePath();
    ctx.fill();
  }

  ctx.globalAlpha = 0.08 + Math.sin(time * 0.8) * 0.025;
  const eldGrad = ctx.createRadialGradient(WORLD_W - 180, 120, 40, WORLD_W - 180, 160, 520);
  eldGrad.addColorStop(0, '#2dd4bf');
  eldGrad.addColorStop(0.6, 'rgba(13, 148, 136, 0.25)');
  eldGrad.addColorStop(1, 'rgba(13, 148, 136, 0)');
  ctx.fillStyle = eldGrad;
  ctx.fillRect(MID_X - 60, -220, MID_X + 60, GROUND_Y + 260);

  ctx.globalAlpha = 0.52;
  for (let i = 0; i < 18; i++) {
    const isLeft = i < 9;
    const base = isLeft ? 160 + i * 62 : MID_X + 40 + (i - 9) * 62;
    const px = base + Math.sin(time * 0.7 + i * 1.9) * 28;
    const py = GROUND_Y - 20 - ((time * (12 + (i % 4) * 4) + i * 47) % 240);
    ctx.fillStyle = isLeft ? '#fde68a' : '#5eead4';
    ctx.beginPath();
    ctx.arc(px, py, isLeft ? 1.8 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// GRAND HALF-FIELD MYTHIC / ELDRITCH JACKPOT RITUAL (Strictly Own Half!)
// ============================================================================
function drawHalfFieldRitual(
  ctx: CanvasRenderingContext2D,
  fx: VisualEffect,
  time: number,
  groundOffset: number
): void {
  const progress = 1 - fx.life / fx.maxLife;
  const fade = progress < 0.14 ? progress / 0.14 : Math.max(0, 1 - (progress - 0.14) / 0.86);
  const isP1 = fx.team === 'p1';
  const clipX = isP1 ? 0 : MID_X;

  ctx.save();
  ctx.beginPath();
  ctx.rect(clipX, -groundOffset - 260, MID_X, GROUND_Y + groundOffset + 320);
  ctx.clip();

  // Half-field sky luminosity wash
  const wash = ctx.createRadialGradient(
    fx.x,
    GROUND_Y - 190,
    20,
    fx.x,
    GROUND_Y - 190,
    MID_X * 0.92
  );
  if (isP1) {
    wash.addColorStop(0, `rgba(254, 243, 199, ${0.42 * fade})`);
    wash.addColorStop(0.5, `rgba(245, 158, 11, ${0.22 * fade})`);
    wash.addColorStop(1, 'rgba(245, 158, 11, 0)');
  } else {
    wash.addColorStop(0, `rgba(94, 234, 212, ${0.38 * fade})`);
    wash.addColorStop(0.5, `rgba(13, 148, 136, ${0.24 * fade})`);
    wash.addColorStop(1, 'rgba(13, 148, 136, 0)');
  }
  ctx.fillStyle = wash;
  ctx.fillRect(clipX, -240, MID_X, GROUND_Y + 260);

  // Diagonal dramatic sun-rays / void rifts
  ctx.save();
  ctx.translate(fx.x, GROUND_Y - 190);
  ctx.rotate((isP1 ? 1 : -1) * progress * 0.45);
  ctx.globalAlpha = 0.28 * fade;
  const rays = isP1 ? 12 : 10;
  for (let i = 0; i < rays; i++) {
    ctx.rotate((Math.PI * 2) / rays);
    ctx.fillStyle = isP1 ? '#fde68a' : '#2dd4bf';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(MID_X * 0.78, -26);
    ctx.lineTo(MID_X * 0.78, 26);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Signature center crest projected in own half sky
  ctx.save();
  ctx.translate(fx.x, GROUND_Y - 188);
  ctx.globalAlpha = 0.72 * fade;
  if (isP1) {
    // Rotating LOTR-inspired golden Solar Astrolabe Mandala!
    ctx.rotate(time * 0.9);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // 8-point radiant star
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.lineTo(Math.cos(a) * 116, Math.sin(a) * 116);
    }
    ctx.stroke();
  } else {
    // Colossal Spectral Eldritch Eye & Writhing Tendrils!
    for (let i = 0; i < 6; i++) {
      const sway = Math.sin(time * 5 + i * 1.4) * 24;
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-210 + i * 84, 210);
      ctx.quadraticCurveTo(-210 + i * 84 + sway, 90, -190 + i * 76 + sway * 1.3, 18);
      ctx.stroke();
    }
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 126, 62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#042f2e';
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#050809';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sharp illuminated seam right on the MID_X half-field border
  ctx.fillStyle = isP1 ? `rgba(254,243,199,${0.6 * fade})` : `rgba(94,234,212,${0.6 * fade})`;
  ctx.fillRect(isP1 ? MID_X - 4 : MID_X, -200, 4, GROUND_Y + 250);

  ctx.restore();
}

// ============================================================================
// DISTINCT ATTACK & SKILL VFX RENDERER
// ============================================================================
function drawSkillEffect(ctx: CanvasRenderingContext2D, fx: VisualEffect, time: number): void {
  const t = 1 - fx.life / fx.maxLife;
  const alpha = Math.max(0, 1 - t);
  const dir = fx.team === 'p1' ? 1 : -1;

  ctx.save();
  if (fx.kind === 'slash') {
    // Tapered sweeping blade arc!
    ctx.translate(fx.x, fx.y);
    ctx.scale(dir, 1);
    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = (1 - t) * (fx.intensity >= 3 ? 11 : 6);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-10, 0, fx.radius, -1.25 + t * 0.5, 1.05 - t * 0.25);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (1 - t) * 3;
    ctx.stroke();
  } else if (fx.kind === 'pillar') {
    // Towering skyward light / flame / abyssal eruption shaft
    const w = fx.radius * (1.1 - t * 0.45);
    const h = 230 + fx.intensity * 65;
    const pGrad = ctx.createLinearGradient(0, fx.y - h, 0, fx.y);
    pGrad.addColorStop(0, 'rgba(255,255,255,0)');
    pGrad.addColorStop(0.65, fx.color);
    pGrad.addColorStop(1, '#ffffff');
    ctx.globalAlpha = alpha * (fx.intensity >= 4 ? 0.72 : 0.58);
    ctx.fillStyle = pGrad;
    ctx.fillRect(fx.x - w * 0.5, fx.y - h, w, h + 6);

    // Ground rune ring ellipse
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 3 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, fx.radius * (0.7 + t * 0.6), 12 * (0.7 + t * 0.4), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.kind === 'fissure') {
    // Ground-shattering seismic crack + shockwave ring!
    ctx.translate(fx.x, fx.y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 4 * (1 - t * 0.6);
    ctx.beginPath();
    ctx.ellipse(0, 0, fx.radius * (0.25 + t * 0.9), 15 * (0.25 + t * 0.9), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Jagged glowing earth cracks radiating out
    ctx.strokeStyle = '#0b0a0e';
    ctx.lineWidth = 5 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.moveTo(-fx.radius * 0.75, 2);
    ctx.lineTo(-fx.radius * 0.3, -6);
    ctx.lineTo(0, 4);
    ctx.lineTo(fx.radius * 0.35, -5);
    ctx.lineTo(fx.radius * 0.8, 3);
    ctx.stroke();
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else if (fx.kind === 'chargeCone') {
    // Piercing lancer shockwave cone
    ctx.translate(fx.x, fx.y);
    ctx.scale(dir, 1);
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 4 * (1 - t * 0.6);
    ctx.beginPath();
    ctx.moveTo(fx.radius * (0.3 + t * 0.7), 0);
    ctx.lineTo(-18, -26 * (0.5 + t * 0.7));
    ctx.moveTo(fx.radius * (0.3 + t * 0.7), 0);
    ctx.lineTo(-18, 26 * (0.5 + t * 0.7));
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(fx.radius * 0.2, 0, 12, 24 * (0.4 + t * 0.7), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (fx.kind === 'beam' && fx.x2 !== undefined && fx.y2 !== undefined) {
    // Lv.4 Solar Lance / Void Disintegration Ray!
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.strokeStyle = fx.secondaryColor || fx.color;
    ctx.lineWidth = fx.radius * 1.9 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.moveTo(fx.x, fx.y);
    ctx.lineTo(fx.x2, fx.y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = fx.radius * 0.62 * (1 - t * 0.6);
    ctx.stroke();

    // Impact flare burst
    ctx.fillStyle = fx.color;
    ctx.beginPath();
    ctx.arc(fx.x2, fx.y2, fx.radius * (1.8 + Math.sin(time * 40) * 0.3) * (1 - t * 0.4), 0, Math.PI * 2);
    ctx.fill();
  } else if (fx.kind === 'shieldRipple') {
    // Hexagonal energy barrier ripple when shield absorbs a blow!
    ctx.translate(fx.x, fx.y);
    ctx.globalAlpha = alpha * 0.9;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 2.8;
    const r = fx.radius * (0.8 + t * 0.35);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  } else if (fx.kind === 'auraWave') {
    // Soft expanding Support heal & haste aura wave
    ctx.globalAlpha = alpha * 0.72;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 3.5 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.ellipse(fx.x, fx.y, fx.radius * (0.18 + t * 0.85), 16 * (0.2 + t * 0.8), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMythicBridge(ctx: CanvasRenderingContext2D, time: number, extraBottom: number): void {
  const wallGrad = ctx.createLinearGradient(0, GROUND_Y - 36, WORLD_W, GROUND_Y - 36);
  wallGrad.addColorStop(0, '#787166');
  wallGrad.addColorStop(0.48, '#4a4a4c');
  wallGrad.addColorStop(1, '#253130');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, GROUND_Y - 32, WORLD_W, 20);

  for (let x = 150; x < WORLD_W - 150; x += 68) {
    const isRight = x > MID_X;
    ctx.fillStyle = isRight ? '#2a3535' : '#6e685e';
    ctx.fillRect(x, GROUND_Y - 40, 26, 9);
    ctx.fillStyle = isRight ? 'rgba(94,234,212,0.16)' : 'rgba(253,230,138,0.22)';
    ctx.fillRect(x, GROUND_Y - 40, 26, 2);
  }

  const roadGrad = ctx.createLinearGradient(0, GROUND_Y - 14, 0, GROUND_Y + 52);
  roadGrad.addColorStop(0, '#5a564f');
  roadGrad.addColorStop(0.4, '#43413e');
  roadGrad.addColorStop(1, '#242326');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, GROUND_Y - 14, WORLD_W, 66);

  const bioTint = ctx.createLinearGradient(0, 0, WORLD_W, 0);
  bioTint.addColorStop(0, 'rgba(217, 179, 108, 0.2)');
  bioTint.addColorStop(0.45, 'rgba(120, 113, 108, 0.04)');
  bioTint.addColorStop(1, 'rgba(20, 184, 166, 0.14)');
  ctx.fillStyle = bioTint;
  ctx.fillRect(0, GROUND_Y - 14, WORLD_W, 66);

  for (let x = 12; x < WORLD_W; x += 56) {
    const w = 48 + ((x * 7) % 10);
    ctx.fillStyle = x < MID_X ? 'rgba(215, 200, 170, 0.12)' : 'rgba(45, 212, 191, 0.07)';
    ctx.beginPath();
    ctx.roundRect(x, GROUND_Y - 10, w, 20, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(10, 12, 16, 0.34)';
    ctx.fillRect(x, GROUND_Y + 12, w + 4, 2);
    ctx.beginPath();
    ctx.roundRect(x - 14, GROUND_Y + 16, w * 0.9, 19, 3);
    ctx.fillStyle = x < MID_X ? 'rgba(180, 165, 138, 0.08)' : 'rgba(30, 80, 74, 0.1)';
    ctx.fill();
  }

  ctx.fillStyle = '#18191e';
  ctx.fillRect(0, GROUND_Y + 48, WORLD_W, extraBottom);
  ctx.fillStyle = '#333238';
  ctx.fillRect(0, GROUND_Y + 42, WORLD_W, 9);
  const rimGrad = ctx.createLinearGradient(0, 0, WORLD_W, 0);
  rimGrad.addColorStop(0, 'rgba(253, 230, 138, 0.38)');
  rimGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.18)');
  rimGrad.addColorStop(1, 'rgba(94, 234, 212, 0.35)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, GROUND_Y + 42, WORLD_W, 2.5);

  ctx.fillStyle = '#0e1015';
  for (let x = 260; x < WORLD_W - 200; x += 210) {
    ctx.beginPath();
    ctx.arc(x, GROUND_Y + 135, 76, Math.PI, 0, false);
    ctx.lineTo(x + 76, GROUND_Y + extraBottom);
    ctx.lineTo(x - 76, GROUND_Y + extraBottom);
    ctx.closePath();
    ctx.fill();
  }

  for (const lx of [310, 520]) {
    ctx.strokeStyle = '#3f362d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(lx, GROUND_Y - 14);
    ctx.lineTo(lx, GROUND_Y - 62);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, GROUND_Y - 66, 2, lx, GROUND_Y - 66, 36);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, GROUND_Y - 66, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, GROUND_Y - 66, 4.5 + Math.sin(time * 9 + lx) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const rx of [WORLD_W - 520, WORLD_W - 310]) {
    ctx.strokeStyle = '#243030';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rx, GROUND_Y - 14);
    ctx.lineTo(rx, GROUND_Y - 62);
    ctx.stroke();
    const glow = ctx.createRadialGradient(rx, GROUND_Y - 66, 2, rx, GROUND_Y - 66, 40);
    glow.addColorStop(0, 'rgba(45, 212, 191, 0.65)');
    glow.addColorStop(1, 'rgba(45, 212, 191, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(rx, GROUND_Y - 66, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#99f6e4';
    ctx.beginPath();
    ctx.arc(rx, GROUND_Y - 66, 4.5 + Math.sin(time * 7 + rx) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHalfFieldZones(
  ctx: CanvasRenderingContext2D,
  p1Alert: number,
  p2Alert: number,
  time: number
): void {
  const pulse = 0.72 + Math.sin(time * 6) * 0.28;
  ctx.save();
  ctx.fillStyle = 'rgba(252, 211, 77, 0.08)';
  ctx.globalAlpha = 0.25 + p1Alert * 0.65 * pulse;
  ctx.fillRect(P1_CASTLE_X + 46, GROUND_Y - 12, MID_X - (P1_CASTLE_X + 46), 54);
  if (p1Alert > 0.05) {
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.55)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MID_X - 2, GROUND_Y - 12);
    ctx.lineTo(MID_X - 2, GROUND_Y + 42);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(45, 212, 191, 0.09)';
  ctx.globalAlpha = 0.25 + p2Alert * 0.65 * pulse;
  ctx.fillRect(MID_X, GROUND_Y - 12, P2_CASTLE_X - 46 - MID_X, 54);
  if (p2Alert > 0.05) {
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(MID_X + 2, GROUND_Y - 12);
    ctx.lineTo(MID_X + 2, GROUND_Y + 42);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCenterObelisk(ctx: CanvasRenderingContext2D, time: number): void {
  const cx = MID_X;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 220, 196, 0.26)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx, GROUND_Y - 168);
  ctx.lineTo(cx, GROUND_Y - 84);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(217, 164, 65, 0.65)';
  ctx.fillRect(cx - 2, GROUND_Y - 14, 4, 58);

  const monoGrad = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
  monoGrad.addColorStop(0, '#78716c');
  monoGrad.addColorStop(0.5, '#44403c');
  monoGrad.addColorStop(1, '#263332');
  ctx.fillStyle = monoGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - 15, GROUND_Y - 14);
  ctx.lineTo(cx - 11, GROUND_Y - 64);
  ctx.lineTo(cx, GROUND_Y - 84);
  ctx.lineTo(cx + 11, GROUND_Y - 64);
  ctx.lineTo(cx + 15, GROUND_Y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const glow = 0.72 + Math.sin(time * 3.8) * 0.28;
  ctx.globalAlpha = glow;
  ctx.fillStyle = '#fcd34d';
  ctx.beginPath();
  ctx.moveTo(cx, GROUND_Y - 60); ctx.lineTo(cx - 6, GROUND_Y - 46); ctx.lineTo(cx, GROUND_Y - 32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2dd4bf';
  ctx.beginPath();
  ctx.moveTo(cx, GROUND_Y - 60); ctx.lineTo(cx + 6, GROUND_Y - 46); ctx.lineTo(cx, GROUND_Y - 32);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ============================================================================
// FORTRESSES (unchanged silhouette mastery, crisp evolving turrets)
// ============================================================================
function drawGondorCitadel(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  hpRatio: number,
  level: number,
  recoil: number,
  hitFlash: number,
  turretAlert: number,
  time: number
): void {
  const pal = TEAM_PALETTE.p1;
  ctx.save();
  ctx.translate(x, groundY);

  ctx.fillStyle = 'rgba(10, 10, 14, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  const marble = ctx.createLinearGradient(-84, 0, 62, 0);
  marble.addColorStop(0, '#f3ebd8');
  marble.addColorStop(0.55, '#c8c0ae');
  marble.addColorStop(1, '#858075');

  ctx.fillStyle = hitFlash > 0 ? '#fffbeb' : marble;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-80, -210 - level * 6, 54, 220 + level * 6, [6, 6, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = level >= 4 ? '#d9a441' : '#1e3a6e';
  ctx.beginPath();
  ctx.moveTo(-84, -210 - level * 6);
  ctx.lineTo(-53, -272 - level * 8);
  ctx.lineTo(-22, -210 - level * 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const wave = Math.sin(time * 4.2) * 5;
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-53, -272 - level * 8);
  ctx.lineTo(-53, -304 - level * 8);
  ctx.stroke();
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-52, -302 - level * 8);
  ctx.quadraticCurveTo(-24, -308 - level * 8 + wave, 2, -296 - level * 8 + wave * 0.7);
  ctx.lineTo(-10, -288 - level * 8 + wave * 0.4);
  ctx.lineTo(2, -279 - level * 8 + wave * 0.7);
  ctx.lineTo(-52, -280 - level * 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hitFlash > 0 ? '#fffbeb' : marble;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-28, -176, 86, 186, [8, 8, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(30,28,26,0.22)';
  for (let row = 0; row < 5; row++) ctx.fillRect(-24, -148 + row * 30, 78, 2.5);

  ctx.fillStyle = '#fbbf24';
  ctx.globalAlpha = 0.8 + Math.sin(time * 3) * 0.15;
  ctx.beginPath();
  ctx.moveTo(-4, -124);
  ctx.arc(4, -124, 8, Math.PI, 0, false);
  ctx.lineTo(12, -88); ctx.lineTo(-4, -88);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2d2219';
  ctx.strokeStyle = '#b48938';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 10); ctx.lineTo(14, -40);
  ctx.arc(34, -40, 20, Math.PI, 0, false);
  ctx.lineTo(54, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e3a6e';
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, -158); ctx.lineTo(48, -158); ctx.lineTo(48, -94); ctx.lineTo(33, -78); ctx.lineTo(18, -94);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#fde68a';
  ctx.beginPath();
  ctx.moveTo(33, -104); ctx.lineTo(33, -140);
  ctx.moveTo(33, -124); ctx.lineTo(24, -134);
  ctx.moveTo(33, -124); ctx.lineTo(42, -134);
  ctx.stroke();

  ctx.fillStyle = '#ddd4c0';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(-28 + i * 23, -192, 15, 18);
    ctx.strokeRect(-28 + i * 23, -192, 15, 18);
  }

  drawGondorTurret(ctx, level, recoil, turretAlert, time);
  drawCastleDamageFX(ctx, hpRatio, time);
  ctx.restore();
  drawCastleHpBar(ctx, x, groundY - 322 - level * 8, hpRatio, pal.light, '#d9a441');
}

function drawGondorTurret(
  ctx: CanvasRenderingContext2D,
  level: number,
  recoil: number,
  alert: number,
  time: number
): void {
  ctx.save();
  ctx.translate(22, -194);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;

  if (level === 1) {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(-18, -10, 36, 14);
    ctx.strokeRect(-18, -10, 36, 14);
    ctx.save();
    ctx.translate(2 - recoil * 10, -22);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#9a6432';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, -19); ctx.quadraticCurveTo(22, 0, 10, 19);
    ctx.stroke();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(10, -18); ctx.lineTo(-10, 0); ctx.lineTo(10, 18);
    ctx.stroke();
    ctx.fillStyle = '#5c381a';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 2;
    ctx.fillRect(-16, -4, 48, 8);
    ctx.strokeRect(-16, -4, 48, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(30, -5); ctx.lineTo(44, 0); ctx.lineTo(30, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (level === 2) {
    ctx.fillStyle = '#4f3a26';
    ctx.beginPath(); ctx.roundRect(-24, -14, 46, 18, 4); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(4 - recoil * 14, -22);
    ctx.rotate(-0.12);
    const bGrad = ctx.createLinearGradient(0, -12, 0, 12);
    bGrad.addColorStop(0, '#64748b'); bGrad.addColorStop(0.5, '#334155'); bGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = bGrad;
    ctx.beginPath(); ctx.roundRect(-14, -12, 54, 24, [10, 4, 4, 10]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(6, -13, 6, 26); ctx.fillRect(34, -15, 9, 30); ctx.strokeRect(34, -15, 9, 30);
    ctx.restore();
  } else if (level === 3) {
    ctx.fillStyle = '#1e3a6e';
    ctx.beginPath(); ctx.roundRect(-22, -32, 42, 30, [10, 10, 4, 4]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath(); ctx.arc(-1, -18, 6, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(6 - recoil * 14, -26);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.roundRect(-6, -14, 52, 11, 3); ctx.roundRect(-6, 3, 52, 11, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(38, -15, 8, 13); ctx.fillRect(38, 2, 8, 13);
    ctx.restore();
  } else {
    const bob = Math.sin(time * 4) * 3;
    ctx.fillStyle = '#b4832c';
    ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-16, -24); ctx.lineTo(16, -24); ctx.lineTo(26, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(4 - recoil * 8, -46 + bob);
    ctx.rotate(time * (1.2 + alert * 2));
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    const sun = ctx.createRadialGradient(4 - recoil * 8, -46 + bob, 2, 4 - recoil * 8, -46 + bob, 26);
    sun.addColorStop(0, '#fffbeb'); sun.addColorStop(0.5, '#fbbf24'); sun.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = sun;
    ctx.beginPath(); ctx.arc(4 - recoil * 8, -46 + bob, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4 - recoil * 8, -64 + bob); ctx.lineTo(18 - recoil * 8, -46 + bob);
    ctx.lineTo(4 - recoil * 8, -28 + bob); ctx.lineTo(-10 - recoil * 8, -46 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawEldritchSpire(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  hpRatio: number,
  level: number,
  recoil: number,
  hitFlash: number,
  turretAlert: number,
  time: number
): void {
  const pal = TEAM_PALETTE.p2;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(-1, 1);

  ctx.fillStyle = 'rgba(5, 10, 12, 0.52)';
  ctx.beginPath(); ctx.ellipse(0, 12, 96, 17, 0, 0, Math.PI * 2); ctx.fill();

  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(time * 1.9 + i * 2.1) * 14;
    ctx.strokeStyle = i === 1 ? '#1e3533' : '#26383a';
    ctx.lineWidth = 14 - i * 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40 + i * 22, -40);
    ctx.quadraticCurveTo(-78 + sway, -135 - i * 18, -32 + sway * 1.3, -210 - i * 22);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const basalt = ctx.createLinearGradient(-84, 0, 62, 0);
  basalt.addColorStop(0, '#171c22'); basalt.addColorStop(0.55, '#253233'); basalt.addColorStop(1, '#121c1d');

  ctx.fillStyle = hitFlash > 0 ? '#ccfbf1' : basalt;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-84, 10); ctx.lineTo(-76, -180 - level * 8); ctx.lineTo(-62, -262 - level * 9);
  ctx.lineTo(-48, -216 - level * 7); ctx.lineTo(-36, -242 - level * 8); ctx.lineTo(-22, -166); ctx.lineTo(-22, 10);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-30, 10); ctx.lineTo(-24, -182); ctx.lineTo(-8, -198); ctx.lineTo(14, -180);
  ctx.lineTo(36, -198); ctx.lineTo(58, -172); ctx.lineTo(64, 10);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  const portal = ctx.createRadialGradient(34, -22, 4, 34, -22, 34);
  portal.addColorStop(0, '#99f6e4'); portal.addColorStop(0.5, '#0d9488'); portal.addColorStop(1, 'rgba(13,148,136,0.15)');
  ctx.fillStyle = portal;
  ctx.beginPath();
  ctx.moveTo(14, 10); ctx.lineTo(14, -38); ctx.quadraticCurveTo(34, -72, 54, -38); ctx.lineTo(54, 10);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.stroke();

  ctx.fillStyle = '#4c1d2a'; ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(18, -158); ctx.lineTo(48, -158); ctx.lineTo(46, -92); ctx.lineTo(37, -104);
  ctx.lineTo(32, -80); ctx.lineTo(25, -102); ctx.lineTo(18, -88);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5eead4';
  ctx.beginPath(); ctx.ellipse(33, -124, 5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b1416';
  ctx.fillRect(32, -132, 2, 16);

  drawEldritchTurret(ctx, level, recoil, turretAlert, time);
  drawCastleDamageFX(ctx, hpRatio, time);
  ctx.restore();
  drawCastleHpBar(ctx, x, groundY - 322 - level * 8, hpRatio, pal.light, '#2dd4bf');
}

function drawEldritchTurret(
  ctx: CanvasRenderingContext2D,
  level: number,
  recoil: number,
  alert: number,
  time: number
): void {
  ctx.save();
  ctx.translate(22, -194);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.2;

  if (level === 1) {
    ctx.fillStyle = '#362d30';
    ctx.fillRect(-18, -10, 36, 14); ctx.strokeRect(-18, -10, 36, 14);
    ctx.save();
    ctx.translate(2 - recoil * 10, -22); ctx.rotate(-0.08);
    ctx.strokeStyle = '#d6d3c7'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(8, -20); ctx.quadraticCurveTo(22, 0, 8, 20); ctx.stroke();
    ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(8, -19); ctx.lineTo(-10, 0); ctx.lineTo(8, 19); ctx.stroke();
    ctx.fillStyle = '#292524'; ctx.fillRect(-16, -4, 48, 8); ctx.strokeRect(-16, -4, 48, 8);
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath(); ctx.moveTo(28, -5); ctx.lineTo(44, 0); ctx.lineTo(28, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (level === 2) {
    ctx.fillStyle = '#1f2428';
    ctx.beginPath(); ctx.roundRect(-24, -14, 46, 18, 4); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(4 - recoil * 14, -22); ctx.rotate(-0.14);
    ctx.fillStyle = '#273435';
    ctx.beginPath(); ctx.roundRect(-14, -13, 52, 26, [12, 4, 4, 12]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2dd4bf'; ctx.fillRect(32, -14, 8, 28);
    ctx.fillStyle = '#99f6e4'; ctx.beginPath(); ctx.arc(4, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (level === 3) {
    ctx.fillStyle = '#3b1522';
    ctx.beginPath(); ctx.roundRect(-22, -32, 42, 30, [10, 10, 4, 4]); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(6 - recoil * 14, -26); ctx.rotate(-0.12);
    ctx.fillStyle = '#1e3a38';
    ctx.beginPath(); ctx.roundRect(-6, -15, 52, 12, 4); ctx.roundRect(-6, 3, 52, 12, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5eead4'; ctx.fillRect(36, -16, 10, 14); ctx.fillRect(36, 2, 10, 14);
    ctx.restore();
  } else {
    const bob = Math.sin(time * 3.8) * 4;
    ctx.fillStyle = '#192226';
    ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-18, -24); ctx.lineTo(18, -24); ctx.lineTo(26, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(4 - recoil * 8, -48 + bob);
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 + time * 0.8;
      ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(ang) * 16, Math.sin(ang) * 10 + Math.sin(time * 5 + i) * 5, Math.cos(ang) * 26, Math.sin(ang) * 20);
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    glow.addColorStop(0, 'rgba(94, 234, 212, 0.85)'); glow.addColorStop(1, 'rgba(13, 148, 136, 0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d2624'; ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 13 + alert * 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.ellipse(4, 0, 6.5, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#050809'; ctx.beginPath(); ctx.ellipse(6, 0, 2.2, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawCastleDamageFX(ctx: CanvasRenderingContext2D, hpRatio: number, time: number): void {
  if (hpRatio < 0.72) {
    ctx.strokeStyle = '#0f0e12'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(14, -150); ctx.lineTo(26, -130); ctx.lineTo(20, -112); ctx.stroke();
  }
  if (hpRatio < 0.42) {
    const puffY = -170 - ((time * 36) % 60);
    ctx.fillStyle = 'rgba(28, 28, 32, 0.44)';
    ctx.beginPath(); ctx.arc(10 + Math.sin(time * 2) * 8, puffY, 17, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCastleHpBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  by: number,
  hpRatio: number,
  fill: string,
  border: string
): void {
  const barW = 94;
  const barH = 9;
  const bx = x - barW / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(12, 15, 22, 0.88)';
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, barW + 4, barH + 4, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = hpRatio > 0.35 ? fill : '#f59e0b';
  ctx.fillRect(bx, by, Math.max(0, barW * Math.max(0, Math.min(1, hpRatio))), barH);
  ctx.restore();
}

// ============================================================================
// REALISTIC-PROPORTIONED, GRITTY TEXTURED UNIT RENDERER + HIT RECOIL + BUFFS
// ============================================================================
function drawUnit(ctx: CanvasRenderingContext2D, u: Unit, time: number): void {
  const dir = u.team === 'p1' ? 1 : -1;
  const pal = TEAM_PALETTE[u.team];
  const baseY = u.y + u.laneOffset;
  const bob =
    u.kind === 'mortar'
      ? Math.sin(time * 4.5 + u.id) * 2 + 2
      : u.state === 'walk'
        ? Math.abs(Math.sin(u.walkPhase)) * 3.8
        : 0;
  const leg = u.state === 'walk' ? Math.sin(u.walkPhase) * 7 : 0;

  let act = 0;
  if (u.state === 'windup') act = -Math.min(1, u.stateTimer / Math.max(0.05, u.windup));
  else if (u.state === 'attack') act = 1;
  else if (u.state === 'recover') act = Math.max(0, 1 - u.stateTimer / 0.22);

  ctx.save();
  ctx.translate(u.x, baseY);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(6, 8, 12, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 2, u.radius * 1.1, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Active haste ring beneath feet
  if (u.hasteTimer > 0) {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 2, u.radius * 1.25, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Buffed rare/mythic rune halo ring on flagstones
  if (u.buffs.length >= 2 || u.rarity === 'epic') {
    ctx.strokeStyle = u.rarity === 'epic' ? '#fcd34d' : pal.magic;
    ctx.lineWidth = u.rarity === 'epic' ? 2.8 : 2;
    ctx.globalAlpha = 0.72 + Math.sin(time * 7 + u.id) * 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 2, u.radius * 1.28, 8.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Apply physical directional hit recoil tilt + squash-stretch!
  const pop = u.spawnAnim > 0 ? 1 + Math.sin(u.spawnAnim * Math.PI) * 0.22 : 1;
  ctx.rotate(u.hitTilt);
  ctx.scale(dir * u.squashX * pop, u.squashY * pop);
  ctx.translate(0, -bob);

  const flash = u.hitFlash > 0;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (u.team === 'p1') {
    switch (u.kind) {
      case 'shield': drawP1RealisticFootman(ctx, leg, act, flash, u.rarity === 'epic'); break;
      case 'archer': drawP1RealisticElfRanger(ctx, leg, act, flash, time); break;
      case 'knight': drawP1RealisticTemplar(ctx, leg, act, flash, time); break;
      case 'mortar': drawP1RealisticWizard(ctx, leg, act, flash, time); break;
      case 'cavalry': drawP1RealisticWhiteRider(ctx, u.walkPhase, act, flash, time); break;
      case 'golem': drawP1RealisticColossus(ctx, leg, act, flash, time); break;
    }
  } else {
    switch (u.kind) {
      case 'shield': drawP2RealisticDeepOne(ctx, leg, act, flash, time); break;
      case 'archer': drawP2RealisticPlagueArcher(ctx, leg, act, flash, time); break;
      case 'knight': drawP2RealisticWraithKnight(ctx, leg, act, flash, time); break;
      case 'mortar': drawP2RealisticEldritchPriest(ctx, leg, act, flash, time); break;
      case 'cavalry': drawP2RealisticNightmareRider(ctx, u.walkPhase, act, flash, time); break;
      case 'golem': drawP2RealisticStarSpawn(ctx, leg, act, flash, time); break;
    }
  }

  // Defense BUFF shimmering hexagonal ward aura overlay
  if (u.shield > 0) {
    ctx.strokeStyle = u.team === 'p1' ? '#93c5fd' : '#5eead4';
    ctx.fillStyle = u.team === 'p1' ? 'rgba(59,130,246,0.1)' : 'rgba(45,212,191,0.1)';
    ctx.lineWidth = u.shieldFlash > 0 ? 3.2 : 1.5;
    ctx.globalAlpha = u.shieldFlash > 0 ? 0.95 : 0.45 + Math.sin(time * 5 + u.id) * 0.15;
    ctx.beginPath();
    ctx.ellipse(0, -u.height * 0.5, u.radius + 7, u.height * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Burning/corrosive DoT ember flicker
  if (u.burnTimer > 0) {
    ctx.fillStyle = '#fb923c';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(Math.sin(time * 18 + u.id) * 6, -u.height * 0.72, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // HP + Shield bar + crisp BUFF crest badges (攻/盾/辅)
  if (u.hp < u.maxHp || u.shield > 0 || u.buffs.length > 0 || u.kind === 'golem' || u.kind === 'knight') {
    const bw = Math.max(30, u.radius * 1.9);
    const bh = 4.5;
    const bx = u.x - bw / 2;
    const by = baseY - u.height - 16;

    // Tiny readable buff tags directly above HP bar
    if (u.buffs.length > 0) {
      const startTagX = u.x - ((u.buffs.length - 1) * 14) / 2;
      ctx.font = '700 9px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      u.buffs.forEach((b, i) => {
        const tx = startTagX + i * 14;
        const ty = by - 8;
        ctx.fillStyle = '#0e1116';
        ctx.strokeStyle = BUFF_META[b].color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tx, ty, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = BUFF_META[b].color;
        ctx.fillText(BUFF_META[b].short, tx, ty + 0.5);
      });
    }

    ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = u.rarity === 'epic' ? '#fcd34d' : pal.light;
    ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, u.hp / u.maxHp)), bh);

    // Shield bar stacked cleanly on top edge of HP bar
    if (u.shield > 0 && u.maxShield > 0) {
      ctx.fillStyle = u.team === 'p1' ? '#60a5fa' : '#5eead4';
      ctx.fillRect(bx, by - 3, bw * Math.max(0, Math.min(1, u.shield / u.maxShield)), 2.5);
    }
  }
}

// ---------- P1: REALISTIC-PROPORTIONED MYTHIC HEROES ----------
function drawP1RealisticFootman(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, _isEpic: boolean): void {
  // Back articulated leg & leather greave
  ctx.fillStyle = '#2d3542';
  ctx.beginPath(); ctx.moveTo(-4 - leg * 0.6, -18); ctx.lineTo(-7 - leg * 0.7, 0); ctx.lineTo(-1 - leg * 0.6, 0); ctx.lineTo(1 - leg * 0.4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.beginPath(); ctx.moveTo(1 + leg * 0.5, -18); ctx.lineTo(2 + leg * 0.7, 0); ctx.lineTo(8 + leg * 0.7, 0); ctx.lineTo(6 + leg * 0.4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Worn draped sapphire surcoat + cloak tail
  const coat = ctx.createLinearGradient(-10, -37, 8, -12);
  coat.addColorStop(0, '#365e9c'); coat.addColorStop(1, '#142646');
  ctx.fillStyle = flash ? '#fef3c7' : coat;
  ctx.beginPath(); ctx.moveTo(-9, -36); ctx.lineTo(8, -36); ctx.lineTo(10, -14); ctx.lineTo(-14, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#92400e'; ctx.fillRect(-8, -22, 16, 3.2);

  // Broad steel pauldrons & sculpted torso
  const steel = ctx.createLinearGradient(-8, -40, 8, -28);
  steel.addColorStop(0, '#f8fafc'); steel.addColorStop(1, '#64748b');
  ctx.fillStyle = flash ? '#fff' : steel;
  ctx.beginPath(); ctx.ellipse(-7, -34, 6, 4.5, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Proportional head with dark shadowed visor & tall Gondor nasal helm
  ctx.fillStyle = flash ? '#fff' : '#d6b698';
  ctx.beginPath(); ctx.ellipse(1, -41, 5.2, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = flash ? '#fff' : steel;
  ctx.beginPath(); ctx.moveTo(-5, -42); ctx.lineTo(-1, -52); ctx.lineTo(3, -54); ctx.lineTo(7, -42); ctx.lineTo(8, -40); ctx.lineTo(-6, -40); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Long steel arming sword
  ctx.save();
  ctx.translate(4, -27);
  ctx.rotate(act < 0 ? -1.25 : act * 1.1 - 0.35);
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath(); ctx.moveTo(0, -2.2); ctx.lineTo(25, -1.8); ctx.lineTo(31, 0); ctx.lineTo(25, 1.8); ctx.lineTo(0, 2.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-1, -6, 3.5, 12);
  ctx.restore();

  // Curved steel-trimmed heater shield
  const sh = ctx.createLinearGradient(3, -36, 17, -11);
  sh.addColorStop(0, '#2a5291'); sh.addColorStop(1, '#0e1d36');
  ctx.fillStyle = flash ? '#fff' : sh;
  ctx.beginPath(); ctx.moveTo(3, -35); ctx.lineTo(16, -35); ctx.quadraticCurveTo(17, -18, 9.5, -10); ctx.quadraticCurveTo(2, -18, 3, -35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(9.5, -24, 2.6, 0, Math.PI * 2); ctx.fill();
}

function drawP1RealisticElfRanger(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const sway = Math.sin(time * 5.2) * 3;
  // Long slender ranger boots
  ctx.fillStyle = '#2d2219';
  ctx.fillRect(-4 - leg * 0.5, -19, 4, 20); ctx.strokeRect(-4 - leg * 0.5, -19, 4, 20);
  ctx.fillRect(2 + leg * 0.5, -19, 4, 20); ctx.strokeRect(2 + leg * 0.5, -19, 4, 20);

  // Flowing emerald-grey Lothlorien cloak
  const cl = ctx.createLinearGradient(-18, -42, 6, -4);
  cl.addColorStop(0, '#3a684d'); cl.addColorStop(1, '#14261c');
  ctx.fillStyle = flash ? '#fff' : cl;
  ctx.beginPath(); ctx.moveTo(-6, -39); ctx.lineTo(-19 - sway, -8); ctx.lineTo(-9, -11); ctx.lineTo(5, -10); ctx.lineTo(6, -36); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Tall agile leather jerkin torso
  ctx.fillStyle = flash ? '#fff' : '#244634';
  ctx.beginPath(); ctx.moveTo(-5, -38); ctx.lineTo(5, -38); ctx.lineTo(6, -18); ctx.lineTo(-6, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Quiver across back
  ctx.fillStyle = '#6c4525'; ctx.fillRect(-10, -40, 4.5, 16); ctx.strokeRect(-10, -40, 4.5, 16);

  // Chiseled elf head & sweeping blonde hair
  ctx.fillStyle = '#f3d891';
  ctx.beginPath(); ctx.moveTo(-4, -44); ctx.lineTo(-13, -27); ctx.lineTo(-2, -32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = flash ? '#fff' : '#ebd0b7';
  ctx.beginPath(); ctx.ellipse(1, -43, 4.8, 5.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-4, -46, 10, 1.8);

  // Tall carved yew longbow with luminous bowstring pull
  const pull = act < 0 ? Math.abs(act) : 0;
  ctx.save();
  ctx.translate(11, -30);
  ctx.strokeStyle = '#c8a15a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-3, -23); ctx.quadraticCurveTo(10, -8, 3, 0); ctx.quadraticCurveTo(10, 8, -3, 23); ctx.stroke();
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-3, -22); ctx.lineTo(-2 - pull * 8, 0); ctx.lineTo(-3, 22); ctx.stroke();
  if (pull > 0.1) {
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-2 - pull * 8, 0); ctx.lineTo(18 - pull * 4, 0); ctx.stroke();
  }
  ctx.restore();
}

function drawP1RealisticTemplar(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const wave = Math.sin(time * 5.8) * 3;
  // Sweeping heavy royal mantle
  ctx.fillStyle = flash ? '#fff' : '#182f57';
  ctx.beginPath(); ctx.moveTo(-10, -50); ctx.quadraticCurveTo(-28, -26 + wave, -24, -4); ctx.lineTo(-4, -12); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Tall armored plate legs
  ctx.fillStyle = '#475569';
  ctx.beginPath(); ctx.roundRect(-9 - leg * 0.45, -24, 7.5, 25, 2); ctx.roundRect(2 + leg * 0.45, -24, 7.5, 25, 2); ctx.fill(); ctx.stroke();

  // Tapered heroic breastplate with specular steel rim
  const plate = ctx.createLinearGradient(-14, -52, 14, -20);
  plate.addColorStop(0, '#f8fafc'); plate.addColorStop(0.5, '#94a3b8'); plate.addColorStop(1, '#334155');
  ctx.fillStyle = flash ? '#fff' : plate;
  ctx.beginPath(); ctx.moveTo(-13, -50); ctx.lineTo(13, -50); ctx.lineTo(9, -22); ctx.lineTo(-9, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-10, -34, 20, 4);
  // Sculpted winged pauldrons
  ctx.fillStyle = '#e5c166';
  ctx.beginPath(); ctx.ellipse(-13, -46, 7.5, 6, -0.35, 0, Math.PI * 2); ctx.ellipse(13, -46, 7.5, 6, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Tall sallet helm + gold wings
  ctx.fillStyle = flash ? '#fff' : '#f1f5f9';
  ctx.beginPath(); ctx.moveTo(-6, -50); ctx.lineTo(-6, -63); ctx.lineTo(0, -68); ctx.lineTo(7, -63); ctx.lineTo(7, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(-1, -59, 8, 2.8);
  ctx.fillStyle = '#fde68a';
  ctx.beginPath(); ctx.moveTo(-5, -58); ctx.lineTo(-22, -74); ctx.lineTo(-14, -51); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Heavy gilded claymore greatsword
  ctx.save();
  ctx.translate(4, -38);
  ctx.rotate(act < 0 ? -1.45 : act * 1.15 - 0.45);
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(40, -2.8); ctx.lineTo(49, 0); ctx.lineTo(40, 2.8); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-2, -10, 5, 20);
  ctx.restore();

  // Sun-engraved tower shield
  ctx.fillStyle = flash ? '#fff' : '#132442';
  ctx.beginPath(); ctx.moveTo(6, -46); ctx.lineTo(20, -46); ctx.lineTo(20, -20); ctx.lineTo(13, -10); ctx.lineTo(6, -20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(13, -30, 4.2, 0, Math.PI * 2); ctx.fill();
}

function drawP1RealisticWizard(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  // Tall majestic Gandalf-silhouette woven wool robes
  const rG = ctx.createLinearGradient(-15, -48, 13, -2);
  rG.addColorStop(0, '#6c7e96'); rG.addColorStop(0.55, '#3b4a63'); rG.addColorStop(1, '#1a2230');
  ctx.fillStyle = flash ? '#fff' : rG;
  ctx.beginPath(); ctx.moveTo(-13 - leg * 0.2, -2); ctx.lineTo(-9, -46); ctx.lineTo(9, -46); ctx.lineTo(14 + leg * 0.2, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-2.5, -43, 5, 38);

  // Flowing draped long white beard & wise face
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath(); ctx.moveTo(-6, -45); ctx.lineTo(8, -45); ctx.lineTo(3, -22); ctx.lineTo(-4, -26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = flash ? '#fff' : '#e8cab0';
  ctx.beginPath(); ctx.ellipse(1, -49, 5.2, 5.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Tall weathered wide-brim pointed hat
  ctx.fillStyle = flash ? '#fff' : '#334155';
  ctx.beginPath(); ctx.moveTo(-18, -51); ctx.lineTo(18, -51); ctx.lineTo(5, -58); ctx.lineTo(-9, -78); ctx.lineTo(-9, -56); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Gnarled tall ancient staff cradling blazing solar orb
  ctx.save();
  ctx.translate(12, -32);
  ctx.rotate(act < 0 ? -0.35 : act > 0 ? 0.55 : 0.1);
  ctx.strokeStyle = '#6c4525'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-3, 28); ctx.lineTo(4, -30); ctx.stroke();
  const g = ctx.createRadialGradient(4, -33, 2, 4, -33, 18);
  g.addColorStop(0, '#fffbeb'); g.addColorStop(0.5, 'rgba(251,191,36,0.85)'); g.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(4, -33, 18 + Math.sin(time * 9) * 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawP1RealisticWhiteRider(ctx: CanvasRenderingContext2D, phase: number, act: number, flash: boolean, time: number): void {
  const gallop = Math.sin(phase * 1.45);
  // Flowing horse tail
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath(); ctx.moveTo(-24, -29); ctx.quadraticCurveTo(-40, -24 + gallop * 5, -38, -6); ctx.lineTo(-22, -20); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Muscular articulated legs
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-16, -18); ctx.lineTo(-21 - gallop * 8, 0);
  ctx.moveTo(-9, -18); ctx.lineTo(-4 + gallop * 8, 0);
  ctx.moveTo(11, -18); ctx.lineTo(15 - gallop * 9, 0);
  ctx.moveTo(16, -18); ctx.lineTo(25 + gallop * 9, 0);
  ctx.stroke();

  // Noble arched-neck muscular steed
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
  const horseG = ctx.createLinearGradient(-22, -38, 22, -16);
  horseG.addColorStop(0, '#ffffff'); horseG.addColorStop(1, '#94a3b8');
  ctx.fillStyle = flash ? '#fff' : horseG;
  ctx.beginPath(); ctx.ellipse(0, -25, 25, 11.5, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1d3a6e';
  ctx.beginPath(); ctx.roundRect(-16, -34, 28, 17, 4); ctx.fill(); ctx.strokeStyle = '#d9a441'; ctx.stroke(); ctx.strokeStyle = OUTLINE;

  ctx.fillStyle = flash ? '#fff' : horseG;
  ctx.beginPath(); ctx.moveTo(13, -30); ctx.lineTo(23, -52); ctx.lineTo(38, -44); ctx.lineTo(31, -35); ctx.lineTo(20, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.moveTo(22, -52); ctx.lineTo(40, -43); ctx.lineTo(26, -39); ctx.closePath(); ctx.fill();

  // Tall leaning lance-knight
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath(); ctx.moveTo(-8, -56); ctx.lineTo(7, -56); ctx.lineTo(9, -32); ctx.lineTo(-9, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -63, 5.5, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2563eb';
  ctx.beginPath(); ctx.moveTo(-3, -68); ctx.lineTo(-22, -74); ctx.lineTo(-13, -62); ctx.closePath(); ctx.fill();

  // Enchanted glowing lance
  const thrust = act > 0 ? 14 : act < 0 ? -6 : 0;
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3.8;
  ctx.beginPath(); ctx.moveTo(-14 + thrust, -42); ctx.lineTo(48 + thrust, -36); ctx.stroke();
  ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(34 + thrust, -36); ctx.lineTo(16 + thrust, -25 + Math.sin(time * 14) * 3); ctx.lineTo(22 + thrust, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath(); ctx.moveTo(45 + thrust, -40); ctx.lineTo(63 + thrust, -36); ctx.lineTo(45 + thrust, -32); ctx.closePath(); ctx.fill();
}

function drawP1RealisticColossus(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const pulse = 0.72 + Math.sin(time * 6) * 0.28;
  const stoneG = ctx.createLinearGradient(-28, -80, 28, -10);
  stoneG.addColorStop(0, '#efe7d4'); stoneG.addColorStop(0.55, '#9d9585'); stoneG.addColorStop(1, '#4c4740');

  ctx.fillStyle = flash ? '#fff' : '#6c665c';
  ctx.beginPath(); ctx.roundRect(-22 - leg * 0.35, -30, 16, 31, 4); ctx.roundRect(6 + leg * 0.35, -30, 16, 31, 4); ctx.fill(); ctx.stroke();

  ctx.fillStyle = flash ? '#fff' : stoneG;
  ctx.beginPath(); ctx.moveTo(-30, -64); ctx.lineTo(0, -78); ctx.lineTo(30, -64); ctx.lineTo(22, -24); ctx.lineTo(-22, -24); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Golden inlaid armor straps & moss patches
  ctx.fillStyle = '#4a6440';
  ctx.beginPath(); ctx.ellipse(-20, -62, 10, 4.5, -0.3, 0, Math.PI * 2); ctx.ellipse(18, -63, 9, 4, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fcd34d'; ctx.globalAlpha = pulse;
  ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(11, -44); ctx.lineTo(0, -28); ctx.lineTo(-11, -44); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;

  // Noble bearded Dwarven monolith helm
  ctx.fillStyle = flash ? '#fff' : '#d6ccb6';
  ctx.beginPath(); ctx.roundRect(-13, -90, 26, 18, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-13, -88, 26, 4);
  ctx.fillStyle = '#fef08a'; ctx.fillRect(1, -81, 8, 3.5);

  ctx.save();
  ctx.translate(23, -46);
  ctx.rotate(act < 0 ? -1.15 : act > 0 ? 0.94 : 0.08);
  ctx.fillStyle = flash ? '#fff' : '#787166';
  ctx.beginPath(); ctx.roundRect(-8, 6, 22, 32, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-8, 14, 22, 5);
  ctx.restore();
}

// ---------- P2: REALISTIC-PROPORTIONED LOVECRAFTIAN HORRORS ----------
function drawP2RealisticDeepOne(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const fin = Math.sin(time * 6) * 2;
  // Jagged amphibious dorsal crest
  ctx.fillStyle = '#1f5e57';
  ctx.beginPath(); ctx.moveTo(-10, -39); ctx.lineTo(-20, -48 + fin); ctx.lineTo(-12, -30); ctx.lineTo(-22, -24); ctx.lineTo(-8, -16); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Sinewy webbed limbs
  ctx.fillStyle = '#23423d';
  ctx.beginPath(); ctx.moveTo(-5 - leg * 0.6, -17); ctx.lineTo(-8 - leg * 0.7, 0); ctx.lineTo(0 - leg * 0.6, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2 + leg * 0.5, -17); ctx.lineTo(3 + leg * 0.7, 0); ctx.lineTo(10 + leg * 0.7, 0); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Wet mottled dark-jade muscular hunched body
  const skin = ctx.createLinearGradient(-10, -38, 10, -10);
  skin.addColorStop(0, '#448278'); skin.addColorStop(1, '#122624');
  ctx.fillStyle = flash ? '#ccfbf1' : skin;
  ctx.beginPath(); ctx.ellipse(2, -27, 10, 15, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Snouted fish-horror skull & yellow eye
  ctx.fillStyle = flash ? '#ccfbf1' : '#3d786e';
  ctx.beginPath(); ctx.ellipse(7, -42, 9.5, 7, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(11, -44, 2.5, 0, Math.PI * 2); ctx.fill();

  // Barbed rusted-iron coral trident
  ctx.save();
  ctx.translate(6, -26);
  ctx.rotate(act < 0 ? -0.85 : act * 0.95 - 0.25);
  ctx.strokeStyle = '#a89f8d'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(28, -4); ctx.stroke();
  ctx.fillStyle = '#5eead4'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(24, -10); ctx.lineTo(38, -4); ctx.lineTo(24, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawP2RealisticPlagueArcher(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const sway = Math.sin(time * 5.2) * 3;
  const rG = ctx.createLinearGradient(-14, -44, 10, -2);
  rG.addColorStop(0, '#5e2331'); rG.addColorStop(1, '#150d14');
  ctx.fillStyle = flash ? '#ccfbf1' : rG;
  ctx.beginPath(); ctx.moveTo(-7, -40); ctx.lineTo(-18 - sway, -5); ctx.lineTo(-9, -11); ctx.lineTo(-2, -3); ctx.lineTo(5, -10); ctx.lineTo(10, -4); ctx.lineTo(7, -37); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1d181e';
  ctx.fillRect(-4 - leg * 0.4, -10, 4, 11); ctx.fillRect(2 + leg * 0.4, -10, 4, 11);

  // Tall pointed cult hood + pale plague-doctor bone beak mask
  ctx.fillStyle = '#3d1520';
  ctx.beginPath(); ctx.moveTo(-10, -37); ctx.lineTo(-5, -58); ctx.lineTo(9, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#dfd7c4';
  ctx.beginPath(); ctx.moveTo(1, -46); ctx.lineTo(15, -39); ctx.lineTo(3, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(5, -42, 1.8, 0, Math.PI * 2); ctx.fill();

  const pull = act < 0 ? Math.abs(act) : 0;
  ctx.save();
  ctx.translate(10, -28);
  ctx.strokeStyle = '#d6d0be'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-2, -19); ctx.quadraticCurveTo(9, -5, 3, 0); ctx.quadraticCurveTo(9, 5, -2, 19); ctx.stroke();
  if (pull > 0.1) {
    ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(20, 0); ctx.stroke();
  }
  ctx.restore();
}

function drawP2RealisticWraithKnight(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const wave = Math.sin(time * 5.8) * 4;
  // Shredded towering Nazgul midnight shroud
  ctx.fillStyle = flash ? '#ccfbf1' : '#121218';
  ctx.beginPath(); ctx.moveTo(-11, -54); ctx.quadraticCurveTo(-30, -30 + wave, -28, -2); ctx.lineTo(-16, -12); ctx.lineTo(-8, -3); ctx.lineTo(-2, -14); ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#292e36';
  ctx.beginPath(); ctx.roundRect(-8 - leg * 0.45, -24, 7.5, 25, 2); ctx.roundRect(2 + leg * 0.45, -24, 7.5, 25, 2); ctx.fill(); ctx.stroke();

  const darkSteel = ctx.createLinearGradient(-14, -52, 14, -20);
  darkSteel.addColorStop(0, '#5a6369'); darkSteel.addColorStop(1, '#12151a');
  ctx.fillStyle = flash ? '#ccfbf1' : darkSteel;
  ctx.beginPath(); ctx.moveTo(-13, -52); ctx.lineTo(13, -52); ctx.lineTo(9, -22); ctx.lineTo(-9, -22); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Tall spiked iron Nazgul crown helm
  ctx.fillStyle = '#181c22';
  ctx.beginPath(); ctx.moveTo(-9, -52); ctx.lineTo(-12, -70); ctx.lineTo(-5, -62); ctx.lineTo(0, -76); ctx.lineTo(5, -62); ctx.lineTo(12, -70); ctx.lineTo(9, -52); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5eead4'; ctx.fillRect(0, -60, 8, 2.8);

  // Jagged cursed Morgul greatsword
  ctx.save();
  ctx.translate(4, -38);
  ctx.rotate(act < 0 ? -1.45 : act * 1.15 - 0.45);
  ctx.fillStyle = '#1f2b2b'; ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, -4.5); ctx.lineTo(40, -3); ctx.lineTo(49, 0); ctx.lineTo(39, 3.5); ctx.lineTo(25, 6); ctx.lineTo(0, 4.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawP2RealisticEldritchPriest(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const rG = ctx.createLinearGradient(-15, -48, 13, -2);
  rG.addColorStop(0, '#441a36'); rG.addColorStop(1, '#100c14');
  ctx.fillStyle = flash ? '#ccfbf1' : rG;
  ctx.beginPath(); ctx.moveTo(-14 - leg * 0.2, -2); ctx.lineTo(-9, -46); ctx.lineTo(9, -46); ctx.lineTo(15 + leg * 0.2, -2); ctx.closePath(); ctx.fill(); ctx.stroke();

  // Animated writhing face tentacles
  for (let i = -1; i <= 1; i++) {
    const tW = Math.sin(time * 7 + i * 1.5) * 4;
    ctx.strokeStyle = '#3b7d72'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(i * 4, -44); ctx.quadraticCurveTo(i * 6 + tW, -32, i * 3 + tW * 1.3, -22); ctx.stroke();
  }

  // Deep eldritch cowl with 3 glowing cosmic eyes
  ctx.fillStyle = '#241326';
  ctx.beginPath(); ctx.ellipse(0, -50, 9.5, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5eead4';
  ctx.beginPath(); ctx.arc(-3, -50, 1.9, 0, Math.PI * 2); ctx.arc(5, -50, 1.9, 0, Math.PI * 2); ctx.arc(1, -55, 2.2, 0, Math.PI * 2); ctx.fill();

  // Levitating grimoire & abyssal green void sphere
  ctx.save();
  ctx.translate(14, -34 + Math.sin(time * 6) * 2.5);
  ctx.rotate(act < 0 ? -0.35 : act > 0 ? 0.55 : 0.1);
  const g = ctx.createRadialGradient(0, -14, 2, 0, -14, 16);
  g.addColorStop(0, '#ccfbf1'); g.addColorStop(0.5, 'rgba(45,212,191,0.85)'); g.addColorStop(1, 'rgba(45,212,191,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -14, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b1522'; ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.6;
  ctx.fillRect(-5, -2, 10, 13); ctx.strokeRect(-5, -2, 10, 13);
  ctx.restore();
}

function drawP2RealisticNightmareRider(ctx: CanvasRenderingContext2D, phase: number, act: number, flash: boolean, time: number): void {
  const gallop = Math.sin(phase * 1.45);
  ctx.fillStyle = 'rgba(45, 212, 191, 0.52)';
  ctx.beginPath(); ctx.moveTo(-24, -29); ctx.quadraticCurveTo(-42, -26 + gallop * 6, -40, -6); ctx.lineTo(-22, -20); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#d6d2c4'; ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-16, -18); ctx.lineTo(-21 - gallop * 8, 0);
  ctx.moveTo(-9, -18); ctx.lineTo(-4 + gallop * 8, 0);
  ctx.moveTo(11, -18); ctx.lineTo(15 - gallop * 9, 0);
  ctx.moveTo(16, -18); ctx.lineTo(25 + gallop * 9, 0);
  ctx.stroke();

  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
  ctx.fillStyle = flash ? '#ccfbf1' : '#16191e';
  ctx.beginPath(); ctx.ellipse(0, -25, 25, 11.5, -0.05, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d6d2c4'; ctx.lineWidth = 2;
  for (let r = -12; r <= 6; r += 6) {
    ctx.beginPath(); ctx.arc(r, -25, 8.5, 0.4, 2.2); ctx.stroke();
  }
  ctx.strokeStyle = OUTLINE;
  ctx.fillStyle = '#ddd7c5';
  ctx.beginPath(); ctx.moveTo(13, -30); ctx.lineTo(24, -52); ctx.lineTo(38, -44); ctx.lineTo(31, -35); ctx.lineTo(20, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(28, -44, 2.6, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#2a1424';
  ctx.beginPath(); ctx.moveTo(-8, -56); ctx.lineTo(7, -56); ctx.lineTo(9, -32); ctx.lineTo(-9, -32); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#121218';
  ctx.beginPath(); ctx.moveTo(-8, -57); ctx.lineTo(0, -76); ctx.lineTo(8, -57); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5eead4'; ctx.fillRect(1, -63, 5, 2.5);

  const thrust = act > 0 ? 14 : act < 0 ? -6 : 0;
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 3.8;
  ctx.beginPath(); ctx.moveTo(-14 + thrust, -42); ctx.lineTo(48 + thrust, -36); ctx.stroke();
  ctx.fillStyle = '#5eead4';
  ctx.beginPath(); ctx.moveTo(42 + thrust, -36); ctx.lineTo(64 + thrust, -36); ctx.lineTo(48 + thrust, -21 + Math.sin(time * 9) * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawP2RealisticStarSpawn(ctx: CanvasRenderingContext2D, leg: number, act: number, flash: boolean, time: number): void {
  const breath = Math.sin(time * 3.5) * 4;
  // Massive membranous articulated bat-wings
  ctx.fillStyle = flash ? '#ccfbf1' : '#182928';
  ctx.strokeStyle = '#090e0f'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-10, -60); ctx.lineTo(-48, -104 + breath); ctx.lineTo(-36, -64 + breath * 0.5); ctx.lineTo(-50, -48); ctx.lineTo(-18, -38); ctx.closePath(); ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#24413c';
  ctx.beginPath(); ctx.roundRect(-22 - leg * 0.35, -28, 16, 29, 4); ctx.roundRect(6 + leg * 0.35, -28, 16, 29, 4); ctx.fill(); ctx.stroke();

  const bodyG = ctx.createLinearGradient(-28, -74, 28, -12);
  bodyG.addColorStop(0, '#367065'); bodyG.addColorStop(0.55, '#1b3b36'); bodyG.addColorStop(1, '#0c1a19');
  ctx.fillStyle = flash ? '#ccfbf1' : bodyG;
  ctx.beginPath(); ctx.ellipse(0, -48, 28, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Bulbous tentacle-maw Cthulhu head + 5 cosmic glowing eyes
  ctx.fillStyle = flash ? '#ccfbf1' : '#356d63';
  ctx.beginPath(); ctx.ellipse(4, -79 + breath * 0.3, 18, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5eead4';
  for (const [ex, ey, er] of [[11, -83, 3.2], [16, -78, 2.2], [6, -78, 2.2], [12, -73, 1.9], [2, -84, 1.8]] as const) {
    ctx.beginPath(); ctx.arc(ex, ey + breath * 0.3, er, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const wave = Math.sin(time * 5 + i * 1.4) * 5;
    ctx.strokeStyle = '#40877a'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(4 + i * 4, -68 + breath * 0.3);
    ctx.quadraticCurveTo(8 + i * 6 + wave, -54, 2 + i * 5 + wave * 1.3, -40);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(23, -48);
  ctx.rotate(act < 0 ? -1.15 : act > 0 ? 0.95 : 0.1);
  ctx.fillStyle = '#244a43'; ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(-8, 6, 20, 32, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d6d3c7';
  ctx.beginPath(); ctx.moveTo(-4, 38); ctx.lineTo(-9, 52); ctx.lineTo(1, 38); ctx.moveTo(5, 38); ctx.lineTo(5, 54); ctx.lineTo(11, 38); ctx.fill();
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (p.kind === 'arrow' || p.kind === 'bolt') {
    const scale = p.kind === 'bolt' ? 1.35 : 1;
    ctx.scale(scale, scale);
    ctx.strokeStyle = p.team === 'p1' ? '#6b4226' : '#d6d2c4';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.fillStyle = p.team === 'p1' ? '#fef08a' : '#2dd4bf';
    ctx.beginPath(); ctx.moveTo(8, -3); ctx.lineTo(16, 0); ctx.lineTo(8, 3); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'fireball') {
    const isP1 = p.team === 'p1';
    ctx.fillStyle = isP1 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(45, 212, 191, 0.55)';
    ctx.beginPath(); ctx.ellipse(-12, 0, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isP1 ? '#f59e0b' : '#0d9488';
    ctx.strokeStyle = isP1 ? '#92400e' : '#ccfbf1';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 8.8 + Math.sin(time * 24) * 1.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = isP1 ? '#fffbeb' : '#99f6e4';
    ctx.beginPath(); ctx.arc(1, 0, 4.4, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'runic' || p.kind === 'arcane') {
    const r = p.kind === 'arcane' ? 12 : 8;
    const c = TEAM_PALETTE[p.team].magic;
    ctx.fillStyle = c; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.ellipse(-16, 0, r * 2, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fefce8'; ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r + 4, 0); ctx.lineTo(0, -r * 0.7); ctx.lineTo(-r, 0); ctx.lineTo(0, r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = p.team === 'p1' ? 'rgba(245, 158, 11, 0.55)' : 'rgba(45, 212, 191, 0.5)';
    ctx.beginPath(); ctx.ellipse(-14, 0, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f2937'; ctx.strokeStyle = p.team === 'p1' ? '#f59e0b' : '#2dd4bf'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    if (!p.active) continue;
    const t = 1 - p.life / p.maxLife;
    const r = p.size + (p.endSize - p.size) * t;
    const alpha = Math.max(0, p.alpha * (1 - t));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, 4 * (1 - t));
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'shard') {
      ctx.rotate(p.rotation); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(0, -r * 0.55); ctx.lineTo(r, 0); ctx.lineTo(0, r * 0.55); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'spark' || p.kind === 'confetti') {
      ctx.rotate(p.rotation); ctx.fillStyle = p.color; ctx.fillRect(-r, -r * 0.35, r * 2, r * 0.7);
    } else {
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, Math.max(0.5, r), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, texts: FloatingText[]): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of texts) {
    const t = 1 - ft.life / ft.maxLife;
    ctx.globalAlpha = Math.max(0, 1 - t * t);
    ctx.font = `700 ${ft.size}px "JetBrains Mono", "Noto Serif SC", serif`;
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.92)';
    ctx.lineWidth = 4;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}

function drawForegroundMistAndProps(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const x = ((time * (14 + i * 3) + i * 260) % (WORLD_W + 300)) - 150;
    const isRight = x > MID_X;
    const mist = ctx.createRadialGradient(x, GROUND_Y + 66, 12, x, GROUND_Y + 66, 130);
    mist.addColorStop(0, isRight ? 'rgba(45, 212, 191, 0.14)' : 'rgba(226, 214, 192, 0.14)');
    mist.addColorStop(1, 'rgba(18, 22, 28, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(x - 140, GROUND_Y + 18, 280, 110);
  }
  ctx.restore();
}
