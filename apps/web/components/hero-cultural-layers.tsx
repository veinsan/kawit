import { KawungMark } from "@/components/kawung-ornament";

/** Centered Kawung Gold medallion crest with flanking hairlines above the hero headline. */
export function HeroCrest() {
  return (
    <div aria-hidden="true" className="mb-2 flex items-center justify-center gap-3">
      <span className="h-px w-12 bg-gradient-to-r from-transparent via-accent-gold/55 to-accent-gold/85 sm:w-16" />
      <span className="flex size-8 items-center justify-center rounded-full border border-accent-gold/45 bg-white/10 shadow-xs backdrop-blur-md">
        <KawungMark size={18} className="text-accent-gold" />
      </span>
      <span className="h-px w-12 bg-gradient-to-l from-transparent via-accent-gold/55 to-accent-gold/85 sm:w-16" />
    </div>
  );
}

/** Crisp vector highland topographic contours, emerald/gold glow & Sundanese aksara watermark (Layer 0). */
export function MegaMendungWaves() {
  return (
    <div aria-hidden="true" className="hero-layer-sky pointer-events-none absolute inset-0 -z-10 overflow-hidden [mask-image:linear-gradient(180deg,black_0%,black_68%,transparent_98%)]">
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full opacity-55"
      >
        <defs>
          <radialGradient id="hero-emerald-glow" cx="50%" cy="54%" r="48%">
            <stop offset="0%" stopColor="#3F8F6C" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#1F5E49" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#04140F" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hero-gold-glow" cx="85%" cy="18%" r="42%">
            <stop offset="0%" stopColor="#B8892B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#B8892B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#hero-emerald-glow)" />
        <rect width="1440" height="900" fill="url(#hero-gold-glow)" />
        <path d="M-60 640C180 540 390 590 660 510C930 430 1120 470 1500 340" stroke="#8FB5A0" strokeWidth="1" opacity="0.32" />
        <path d="M-60 700C200 605 420 650 690 570C960 490 1160 525 1500 405" stroke="#8FB5A0" strokeWidth="1" opacity="0.24" />
        <path d="M-60 760C220 670 450 710 720 630C990 550 1190 585 1500 470" stroke="#B8892B" strokeWidth="1" opacity="0.26" />
        <path d="M-60 575C160 480 360 525 630 450C900 375 1090 415 1500 280" stroke="#8FB5A0" strokeWidth="0.9" opacity="0.18" />
        <path d="M-60 220C220 150 480 190 780 140C1060 95 1260 125 1500 75" stroke="#8FB5A0" strokeWidth="0.9" opacity="0.16" />
      </svg>

      {/* Subtle Sundanese aksara watermark */}
      <span className="absolute top-[14%] right-[4%] hidden font-[family-name:var(--font-aksara)] text-[140px] leading-none text-accent-gold/[0.06] select-none lg:block">
        ᮊᮝᮤᮒ᮪
      </span>
    </div>
  );
}

/** Stylized soft Sundanese highland clouds drifting at their own parallax depth (Layer 1). */
export function PrianganClouds() {
  return (
    <div aria-hidden="true" className="hero-layer-clouds pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {/* Left upper cloud */}
      <svg
        viewBox="0 0 160 72"
        fill="none"
        className="absolute top-[25%] left-[12%] hidden w-28 opacity-85 drop-shadow-[0_8px_14px_rgba(15,59,46,0.12)] sm:block lg:w-36"
      >
        <path
          d="M28 56H128C141 56 150 48 150 38C150 29 142 22 132 22C129 22 126 23 123 24C119 12 106 4 91 4C74 4 60 14 56 28C53 26 48 25 43 25C29 25 18 34 18 44C18 51 22 56 28 56Z"
          fill="#F9F5EB"
        />
        <path
          d="M36 50C52 50 64 42 78 42C94 42 108 50 128 50"
          stroke="#D9C6A3"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>

      {/* Right upper cloud */}
      <svg
        viewBox="0 0 160 72"
        fill="none"
        className="absolute top-[23%] right-[13%] hidden w-24 opacity-85 drop-shadow-[0_8px_14px_rgba(15,59,46,0.12)] sm:block lg:w-34"
      >
        <path
          d="M30 56H126C139 56 148 48 148 39C148 30 140 23 130 23C126 23 122 24 119 26C114 14 102 6 88 6C73 6 60 15 56 28C52 26 48 25 43 25C30 25 20 34 20 44C20 51 24 56 30 56Z"
          fill="#F9F5EB"
        />
        <path
          d="M40 49C56 49 68 41 84 41C100 41 114 49 130 49"
          stroke="#D9C6A3"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.65"
        />
      </svg>

      {/* Lower-left small drifting cloud */}
      <svg
        viewBox="0 0 120 52"
        fill="none"
        className="absolute bottom-[22%] left-[16%] hidden w-20 opacity-75 drop-shadow-[0_6px_12px_rgba(15,59,46,0.1)] lg:block"
      >
        <path
          d="M22 42H96C106 42 112 36 112 29C112 22 106 17 98 17C95 17 92 18 89 19C86 10 77 4 66 4C54 4 44 11 41 21C38 20 35 19 31 19C21 19 14 25 14 33C14 38 17 42 22 42Z"
          fill="#F9F5EB"
        />
      </svg>
    </div>
  );
}

/** Foreground sweeping Batik Kawung corner ribbons, coffee leaves, blossom, and compass.
 * Left wing parts left & fades on scroll; right wing parts right & fades on scroll; fixed on hover. */
export function BatikCornerRibbons() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden [mask-image:linear-gradient(180deg,black_0%,black_84%,transparent_100%)]">
      {/* Bottom-left coffee leaves & sweeping Batik Kawung ribbon */}
      <svg
        viewBox="0 0 420 220"
        fill="none"
        className="hero-wing-left absolute -bottom-3 -left-6 w-[260px] sm:w-[340px] lg:w-[420px]"
      >
        {/* Coffee leaves tucked behind ribbon */}
        <path
          d="M28 135C16 96 18 62 34 38C56 58 66 94 56 132Z"
          fill="#5B8C4E"
        />
        <path d="M34 42C40 72 44 102 42 132" stroke="#3A6434" strokeWidth="1.6" strokeLinecap="round" />
        <path
          d="M52 142C52 104 68 74 96 58C104 88 94 122 72 144Z"
          fill="#76A45C"
        />
        <path d="M94 61C84 88 72 114 62 140" stroke="#4D7A3C" strokeWidth="1.5" strokeLinecap="round" />

        {/* Sweeping Batik Kawung ribbon */}
        <defs>
          <pattern id="kawung-ribbon-l" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
            <rect width="24" height="24" fill="#633D29" />
            <path d="M12 2L22 12L12 22L2 12Z" stroke="#D9B166" strokeWidth="1.2" fill="none" opacity="0.85" />
            <path d="M12 6.5L17.5 12L12 17.5L6.5 12Z" stroke="#D9B166" strokeWidth="0.9" fill="none" opacity="0.65" />
            <circle cx="12" cy="12" r="1.6" fill="#E8CA87" />
          </pattern>
        </defs>
        <path
          d="M-20 112C88 128 186 178 395 232L355 250C156 200 72 162 -20 154Z"
          fill="url(#kawung-ribbon-l)"
          stroke="#D9B166"
          strokeWidth="2.2"
        />
      </svg>

      {/* Bottom-right coffee leaves, white coffee blossom, compass, and Batik Kawung ribbon */}
      <svg
        viewBox="0 0 420 220"
        fill="none"
        className="hero-wing-right absolute -right-6 -bottom-3 w-[260px] sm:w-[340px] lg:w-[420px]"
      >
        {/* Subtle compass rose */}
        <g transform="translate(362 96)" opacity="0.65">
          <circle cx="0" cy="0" r="14" stroke="#D9B166" strokeWidth="1.2" />
          <path d="M0 -10L3 0L0 10L-3 0Z" fill="#D9B166" opacity="0.7" />
          <path d="M-10 0L0 -3L10 0L0 3Z" fill="#FAF8F2" opacity="0.35" />
          <text x="0" y="-18" textAnchor="middle" fill="#D9B166" fontSize="9" fontWeight="600">
            U
          </text>
        </g>

        {/* Coffee leaves */}
        <path
          d="M366 140C378 102 372 72 350 52C332 74 328 108 340 142Z"
          fill="#5B8C4E"
        />
        <path d="M350 56C348 84 348 112 352 140" stroke="#3A6434" strokeWidth="1.5" strokeLinecap="round" />
        <path
          d="M336 146C328 114 308 92 282 84C282 112 296 138 320 152Z"
          fill="#76A45C"
        />

        {/* Sweeping Batik Kawung ribbon */}
        <defs>
          <pattern id="kawung-ribbon-r" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
            <rect width="24" height="24" fill="#633D29" />
            <path d="M12 2L22 12L12 22L2 12Z" stroke="#D9B166" strokeWidth="1.2" fill="none" opacity="0.85" />
            <path d="M12 6.5L17.5 12L12 17.5L6.5 12Z" stroke="#D9B166" strokeWidth="0.9" fill="none" opacity="0.65" />
            <circle cx="12" cy="12" r="1.6" fill="#E8CA87" />
          </pattern>
        </defs>
        <path
          d="M440 120C336 134 226 178 24 232L64 250C256 202 348 168 440 162Z"
          fill="url(#kawung-ribbon-r)"
          stroke="#D9B166"
          strokeWidth="2.2"
        />

        {/* White coffee blossom */}
        <g transform="translate(332 136)">
          <ellipse cx="0" cy="-9" rx="4.5" ry="9" fill="#FAF8F2" />
          <ellipse cx="8.5" cy="-3" rx="4.5" ry="9" transform="rotate(72 8.5 -3)" fill="#FAF8F2" />
          <ellipse cx="5.5" cy="7.5" rx="4.5" ry="9" transform="rotate(144 5.5 7.5)" fill="#FAF8F2" />
          <ellipse cx="-5.5" cy="7.5" rx="4.5" ry="9" transform="rotate(216 -5.5 7.5)" fill="#FAF8F2" />
          <ellipse cx="-8.5" cy="-3" rx="4.5" ry="9" transform="rotate(288 -8.5 -3)" fill="#FAF8F2" />
          <circle cx="0" cy="0" r="4" fill="#D9B166" />
        </g>
      </svg>
    </div>
  );
}
