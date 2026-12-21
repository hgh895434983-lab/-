export function GameLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`relative select-none flex flex-col items-center ${className}`} aria-label="转盘战争">
      <svg
        viewBox="0 0 640 245"
        className="w-[min(580px,88vw)] h-auto overflow-visible drop-shadow-[0_14px_30px_rgba(0,0,0,0.72)]"
        role="img"
        aria-label="转盘战争"
      >
        <defs>
          {/* Left solar / forged gold gradients */}
          <linearGradient id="zzGoldBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="28%" stopColor="#fde68a" />
            <stop offset="56%" stopColor="#d97706" />
            <stop offset="86%" stopColor="#92400e" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>

          <linearGradient id="zzBrassBevel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="45%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>

          <linearGradient id="zzSplitRim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="44%" stopColor="#d97706" />
            <stop offset="56%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#0f766e" />
          </linearGradient>

          <linearGradient id="zzSteelBlade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>

          <linearGradient id="zzAbyssShaft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#99f6e4" />
            <stop offset="45%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#042f2e" />
          </linearGradient>

          <radialGradient id="zzCoreGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#0d9488" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* Clip for animated light sheen sweeping across typography */}
          <clipPath id="zzTitleClip">
            <text
              x="320"
              y="184"
              textAnchor="middle"
              fontFamily="'Noto Serif SC', Georgia, serif"
              fontWeight="900"
              fontSize="94"
              letterSpacing="16"
            >
              转盘战争
            </text>
          </clipPath>

          <filter id="zzSoftGlow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Ambient Halo behind the Great Wheel */}
        <circle cx="320" cy="108" r="108" fill="url(#zzCoreGlow)" opacity="0.65" />

        {/* Crossed Mythic Greatsword (Solar Left) & Eldritch Trident (Abyss Right) */}
        <g transform="translate(320, 108)">
          {/* Greatsword angled top-left to bottom-right */}
          <g transform="rotate(-40)">
            <path
              d="M-6,-116 L0,-132 L6,-116 L5,44 L-5,44 Z"
              fill="url(#zzSteelBlade)"
              stroke="#0f172a"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <line x1="0" y1="-112" x2="0" y2="38" stroke="#fef3c7" strokeWidth="1.4" opacity="0.65" />
            {/* Winged golden crossguard */}
            <path
              d="M-26,44 Q-10,36 0,40 Q10,36 26,44 L22,52 Q8,46 0,49 Q-8,46 -22,52 Z"
              fill="url(#zzBrassBevel)"
              stroke="#1c1917"
              strokeWidth="2.2"
            />
            <rect x="-4.5" y="50" width="9" height="24" rx="2" fill="#451a03" stroke="#1c1917" strokeWidth="1.8" />
            <circle cx="0" cy="79" r="7" fill="#fbbf24" stroke="#1c1917" strokeWidth="2" />
            <circle cx="0" cy="79" r="3" fill="#2563eb" />
          </g>

          {/* Abyssal Trident angled top-right to bottom-left */}
          <g transform="rotate(40)">
            <rect x="-4" y="-82" width="8" height="162" rx="2" fill="url(#zzAbyssShaft)" stroke="#042f2e" strokeWidth="2.2" />
            {/* Trident fork crown */}
            <path
              d="M0,-128 L-6,-98 L-2,-92 L-2,-78 L2,-78 L2,-92 L6,-98 Z"
              fill="#99f6e4"
              stroke="#042f2e"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M-22,-112 L-14,-82 Q-8,-76 0,-76 Q8,-76 14,-82 L22,-112 L10,-89 Q4,-85 0,-85 Q-4,-85 -10,-89 Z"
              fill="url(#zzAbyssShaft)"
              stroke="#042f2e"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="-76" r="4" fill="#5eead4" filter="url(#zzSoftGlow)" />
            <path d="M-5,76 L0,90 L5,76 Z" fill="#2dd4bf" stroke="#042f2e" strokeWidth="1.8" />
          </g>
        </g>

        {/* Outer Rotating Great Roulette Gear Ring */}
        <g transform="translate(320, 108)">
          <g className="animate-logo-spin-slow">
            <circle r="76" fill="#0d1118" fillOpacity="0.88" stroke="url(#zzSplitRim)" strokeWidth="5.5" />
            <circle r="67" fill="none" stroke="#1e293b" strokeWidth="6" />
            {/* 12 Carved Wheel Teeth / Compass Divisions */}
            {Array.from({ length: 12 }).map((_, i) => {
              const deg = i * 30;
              const isMajor = i % 3 === 0;
              const color = i >= 1 && i <= 5 ? '#2dd4bf' : '#fbbf24';
              return (
                <g key={i} transform={`rotate(${deg})`}>
                  <rect
                    x={isMajor ? -4.5 : -2.6}
                    y={isMajor ? -84 : -81}
                    width={isMajor ? 9 : 5.2}
                    height={isMajor ? 10 : 7}
                    rx="1.5"
                    fill={color}
                    stroke="#0c0e14"
                    strokeWidth="1.6"
                  />
                  <line x1="0" y1="-69" x2="0" y2="-56" stroke={color} strokeWidth={isMajor ? 2.4 : 1.3} opacity="0.85" />
                </g>
              );
            })}
            {/* Split Rune Arcs */}
            <path d="M-61,0 A61,61 0 0,1 0,-61" fill="none" stroke="#fde68a" strokeWidth="1.8" strokeDasharray="6 5" opacity="0.8" />
            <path d="M0,-61 A61,61 0 0,1 61,0" fill="none" stroke="#5eead4" strokeWidth="1.8" strokeDasharray="6 5" opacity="0.8" />
          </g>
        </g>

        {/* Inner Counter-Rotating Astrolabe Star Ring */}
        <g transform="translate(320, 108)">
          <g className="animate-logo-spin-reverse">
            <circle r="48" fill="none" stroke="url(#zzSplitRim)" strokeWidth="2.4" opacity="0.92" />
            <polygon
              points="0,-52 13,-13 52,0 13,13 0,52 -13,13 -52,0 -13,-13"
              fill="none"
              stroke="#fde68a"
              strokeWidth="1.6"
              opacity="0.7"
            />
            <polygon
              points="37,-37 9,-9 37,37 9,9 -37,37 -9,9 -37,-37 -9,-9"
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="1.3"
              opacity="0.6"
            />
          </g>
        </g>

        {/* Central Split Emblem Jewel (Solar Crown Diamond + Eldritch Eye) */}
        <g transform="translate(320, 108)" className="animate-logo-core-pulse">
          <circle r="29" fill="#0d1118" stroke="url(#zzSplitRim)" strokeWidth="3.5" />
          {/* Left Gold Half */}
          <path d="M0,-24 A24,24 0 0,0 0,24 Z" fill="#1e293b" />
          <path d="M0,-20 L-16,0 L0,20 Z" fill="#f59e0b" opacity="0.92" />
          <path d="M0,-12 L-8,0 L0,12 Z" fill="#fef3c7" />
          {/* Right Eldritch Half */}
          <path d="M0,-24 A24,24 0 0,1 0,24 Z" fill="#042f2e" />
          <path d="M0,-13 Q14,-8 18,0 Q14,8 0,13 Z" fill="#115e59" stroke="#5eead4" strokeWidth="1.5" />
          <path d="M0,-9 Q5,0 0,9 Q-1,0 0,-9 Z" fill="#042f2e" stroke="#99f6e4" strokeWidth="1.2" />
          {/* Dividing vertical light seam */}
          <line x1="0" y1="-25" x2="0" y2="25" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
        </g>

        {/* Ornate Engraved Horizontal Plaque Backdrop behind Title */}
        <g>
          <path
            d="M46,144 L92,130 H548 L594,144 L568,196 H72 Z"
            fill="#0b0f17"
            fillOpacity="0.86"
            stroke="url(#zzSplitRim)"
            strokeWidth="2.4"
          />
          {/* Inner filigree corners */}
          <path d="M98,136 H542" stroke="#fde68a" strokeWidth="1.1" opacity="0.45" />
          <path d="M84,190 H556" stroke="#5eead4" strokeWidth="1.1" opacity="0.45" />
          {/* Left & Right spearhead finials */}
          <polygon points="34,166 56,154 64,166 56,178" fill="#fbbf24" stroke="#0b0f17" strokeWidth="2" />
          <polygon points="606,166 584,154 576,166 584,178" fill="#2dd4bf" stroke="#0b0f17" strokeWidth="2" />
        </g>

        {/* Main Display Wordmark: 转盘战争 */}
        <g>
          {/* Heavy outer silhouette shadow */}
          <text
            x="320"
            y="186"
            textAnchor="middle"
            fontFamily="'Noto Serif SC', Georgia, serif"
            fontWeight="900"
            fontSize="94"
            letterSpacing="16"
            fill="#050608"
            stroke="#050608"
            strokeWidth="15"
            strokeLinejoin="round"
            opacity="0.9"
          >
            转盘战争
          </text>
          {/* Sculpted Gold Metallic Stroke + Fill */}
          <text
            x="320"
            y="184"
            textAnchor="middle"
            fontFamily="'Noto Serif SC', Georgia, serif"
            fontWeight="900"
            fontSize="94"
            letterSpacing="16"
            fill="url(#zzGoldBody)"
            stroke="#1b140d"
            strokeWidth="9"
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            转盘战争
          </text>
          {/* Thin top specular rim */}
          <text
            x="320"
            y="182.5"
            textAnchor="middle"
            fontFamily="'Noto Serif SC', Georgia, serif"
            fontWeight="900"
            fontSize="94"
            letterSpacing="16"
            fill="none"
            stroke="#fef9c3"
            strokeWidth="1.4"
            opacity="0.55"
          >
            转盘战争
          </text>
          {/* Animated metallic sheen swept strictly inside the letterforms */}
          <g clipPath="url(#zzTitleClip)">
            <rect
              x="120"
              y="90"
              width="70"
              height="120"
              fill="#fffbeb"
              opacity="0.55"
              className="animate-logo-shimmer"
            />
          </g>
        </g>

        {/* Bottom Ornamental Blade-Rule */}
        <g transform="translate(0, 214)">
          <path d="M126,6 H296" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" opacity="0.88" />
          <path d="M344,6 H514" stroke="#2dd4bf" strokeWidth="2.6" strokeLinecap="round" opacity="0.88" />
          <polygon points="320,-7 334,6 320,19 306,6" fill="#0d1118" stroke="url(#zzSplitRim)" strokeWidth="2.4" />
          <polygon points="320,-2 325,6 320,14 315,6" fill="#fef08a" />
          <circle cx="122" cy="6" r="3.4" fill="#fde68a" />
          <circle cx="518" cy="6" r="3.4" fill="#5eead4" />
        </g>
      </svg>
    </div>
  );
}
