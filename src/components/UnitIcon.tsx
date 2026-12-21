import type { ReelSymbol, Team } from '../game/types';

interface UnitIconProps {
  symbol: ReelSymbol;
  team?: Team;
  className?: string;
}

export function UnitIcon({ symbol, team = 'p1', className = 'w-8 h-8' }: UnitIconProps) {
  if (team === 'p2') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
        {symbol === 'shield' && (
          // 深潜鱼人 (Deep-One finned warrior + coral trident blade)
          <g stroke="#0e1416" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
            <path d="M11 37L34 11" stroke="#c8c0ac" strokeWidth="3.2" />
            <path d="M30 8L41 7L38 18L33 13L30 8Z" fill="#5eead4" />
            <path d="M14 14C10 20 12 31 19 37C27 35 33 27 31 18C27 12 19 10 14 14Z" fill="#2d665c" />
            <path d="M14 17L9 14L12 22L8 25L13 28" fill="#1e4a44" />
            <circle cx="25" cy="21" r="3" fill="#fef08a" stroke="none" />
          </g>
        )}
        {symbol === 'archer' && (
          // 夜魇唤魔 (Beaked cultist plague mask + cursed bone bow)
          <g stroke="#0e1416" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
            <path d="M14 38L20 12L32 24L20 38H14Z" fill="#4f1c2b" />
            <path d="M22 18L39 24L26 28Z" fill="#dfd7c4" />
            <circle cx="25" cy="22" r="2.2" fill="#2dd4bf" stroke="none" />
            <path d="M32 8C42 15 40 31 32 39" stroke="#d4cdb9" strokeWidth="3.2" />
            <path d="M28 24H42" stroke="#5eead4" strokeWidth="2.4" />
          </g>
        )}
        {symbol === 'knight' && (
          // 黑甲戒灵 (Horned Nazgul crown helm + cursed teal gaze)
          <g stroke="#0e1416" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
            <path d="M13 38V17L11 9L19 15L24 6L29 15L37 9L35 17V38L24 41L13 38Z" fill="#262a31" />
            <path d="M16 22H32V27H16Z" fill="#090c10" />
            <path d="M18 24.5H22M26 24.5H30" stroke="#5eead4" strokeWidth="2.6" />
            <path d="M24 27V39" stroke="#475569" strokeWidth="2" />
          </g>
        )}
        {symbol === 'mortar' && (
          // 星骸祭司 (Multi-eyed tentacle cowl + eldritch orb)
          <g stroke="#0e1416" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
            <path d="M12 24C12 12 36 12 36 24V30H12V24Z" fill="#3a172d" />
            <path d="M16 30C15 36 11 40 11 40M22 30C22 37 19 41 19 41M28 30C29 37 32 41 32 41M33 30C35 36 39 39 39 39" stroke="#3c7a6e" strokeWidth="3.6" />
            <circle cx="24" cy="18" r="2.6" fill="#5eead4" stroke="none" />
            <circle cx="18" cy="23" r="2.1" fill="#5eead4" stroke="none" />
            <circle cx="30" cy="23" r="2.1" fill="#5eead4" stroke="none" />
          </g>
        )}
        {symbol === 'cavalry' && (
          // 梦魇骨骑 (Equine skull + hooked teal halberd)
          <g stroke="#0e1416" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
            <path d="M7 11H38" stroke="#475569" strokeWidth="3" />
            <path d="M32 11L44 11L36 22L32 11Z" fill="#5eead4" />
            <path d="M11 39L14 25L25 20L36 28L31 35L23 32L21 39H11Z" fill="#dfd9c8" />
            <circle cx="26" cy="26" r="2.4" fill="#2dd4bf" stroke="none" />
          </g>
        )}
        {symbol === 'golem' && (
          // 星之眷族 (Cthulhu Star-Spawn head + wings + tentacles!)
          <g stroke="#0e1416" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
            <path d="M14 22L4 10L6 29L14 28Z" fill="#1f3b3a" />
            <path d="M34 22L44 10L42 29L34 28Z" fill="#1f3b3a" />
            <ellipse cx="24" cy="20" rx="11" ry="10" fill="#2f665d" />
            <path d="M17 26C16 34 13 40 13 40M22 28C22 36 20 42 20 42M26 28C27 36 29 42 29 42M31 26C33 34 36 40 36 40" stroke="#40877a" strokeWidth="3.6" />
            <circle cx="20" cy="18" r="2.2" fill="#5eead4" stroke="none" />
            <circle cx="28" cy="18" r="2.2" fill="#5eead4" stroke="none" />
            <circle cx="24" cy="14" r="1.7" fill="#fef08a" stroke="none" />
          </g>
        )}
        {symbol === 'coin' && (
          // 古神印记 (Eldritch glowing Elder Sign medallion)
          <g stroke="#115e59" strokeWidth="2" strokeLinejoin="round">
            <circle cx="24" cy="24" r="15" fill="#134e4a" stroke="#5eead4" />
            <path d="M24 11L32 34L12 20H36L16 34L24 11Z" fill="none" stroke="#99f6e4" strokeWidth="2.2" />
            <circle cx="24" cy="24" r="3" fill="#fef08a" stroke="none" />
          </g>
        )}
      </svg>
    );
  }

  // P1: Noble Mythic / Lord of the Rings Icons
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      {symbol === 'shield' && (
        // 秘银誓卫
        <g stroke="#14181f" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 37L34 11" stroke="#cbd5e1" strokeWidth="3.8" />
          <path d="M13 28L21 35" stroke="#d9a441" strokeWidth="3.2" />
          <path d="M16 12H34V25C34 32 25 38 25 38C25 38 16 32 16 25V12Z" fill="#24477d" stroke="#d9a441" />
          <path d="M25 18L27.5 23.5L25 29L22.5 23.5L25 18Z" fill="#fde68a" stroke="none" />
        </g>
      )}
      {symbol === 'archer' && (
        // 精灵游侠
        <g stroke="#14181f" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M17 8C29 14 27 21 23 24C27 27 29 34 17 40" stroke="#c8a15a" strokeWidth="3.8" />
          <path d="M17 9V39" stroke="#f8fafc" strokeWidth="1.4" />
          <path d="M11 24H38" stroke="#7c4d25" strokeWidth="2.6" />
          <path d="M33 19L41 24L33 29L35.5 24L33 19Z" fill="#fde68a" stroke="#92400e" strokeWidth="1.5" />
          <path d="M10 20L15 24L10 28" fill="#2d6a4f" stroke="#1b4332" strokeWidth="1.5" />
        </g>
      )}
      {symbol === 'knight' && (
        // 圣光重骑
        <g stroke="#14181f" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M15 19L6 8L18 14Z" fill="#fde68a" />
          <path d="M33 19L42 8L30 14Z" fill="#fde68a" />
          <path d="M15 16C15 11 33 11 33 16V30L24 39L15 30V16Z" fill="#e2e8f0" />
          <path d="M17 22H31V26H17Z" fill="#0f172a" />
          <path d="M22.2 12H25.8V36L24 38L22.2 36V12Z" fill="#d9a441" />
        </g>
      )}
      {symbol === 'mortar' && (
        // 苍穹巫师 (Gandalf hat + glowing solar staff)
        <g stroke="#14181f" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M7 29H35L27 23L21 7L16 23L7 29Z" fill="#3b4d6b" />
          <path d="M15 25H28V28H15Z" fill="#d9a441" />
          <path d="M36 40V18" stroke="#6c4525" strokeWidth="3.2" />
          <circle cx="36" cy="14" r="6" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" />
          <circle cx="36" cy="14" r="3" fill="#fffbeb" stroke="none" />
        </g>
      )}
      {symbol === 'cavalry' && (
        // 白鬃圣骑
        <g stroke="#14181f" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M6 12H36" stroke="#d9a441" strokeWidth="3" />
          <path d="M33 8L44 12L33 16L36 12L33 8Z" fill="#fef08a" />
          <path d="M25 12L14 19L19 12Z" fill="#2563eb" />
          <path d="M11 40L15 26L26 20L36 27L31 33L24 31L22 40H11Z" fill="#f8fafc" />
          <path d="M20 22L28 19L32 25L23 27Z" fill="#d9a441" />
          <circle cx="28" cy="26" r="1.4" fill="#1b1917" stroke="none" />
        </g>
      )}
      {symbol === 'golem' && (
        // 石像守卫 (Dwarven-style marble & gold rune guardian)
        <g stroke="#14181f" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 16L24 9L36 16L32 39H16L12 16Z" fill="#c8c0ae" />
          <path d="M12 16L24 9L36 16L36 20H12V16Z" fill="#d9a441" />
          <rect x="18" y="18" width="12" height="5" rx="1.5" fill="#44403c" />
          <rect x="20" y="19.5" width="8" height="2" rx="1" fill="#fef08a" stroke="none" />
          <path d="M24 26L29 31L24 36L19 31Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.4" />
        </g>
      )}
      {symbol === 'coin' && (
        // 王冠金币
        <g stroke="#78350f" strokeWidth="2.1" strokeLinejoin="round">
          <circle cx="24" cy="24" r="15" fill="#d9a441" />
          <circle cx="24" cy="24" r="10.8" fill="#fde68a" stroke="#b45309" strokeWidth="1.8" />
          <path d="M17 29L16 20L21 23L24 17L27 23L32 20L31 29H17Z" fill="#b45309" stroke="none" />
        </g>
      )}
    </svg>
  );
}
