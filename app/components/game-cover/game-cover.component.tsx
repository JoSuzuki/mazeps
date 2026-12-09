/**
 * Capas ilustradas dos jogos (arte original, SVG leve, sem imagens externas).
 * Cores fixas da paleta Mazeps: ilustrações são a exceção à regra dos tokens.
 */
const PALETTE = {
  green: '#1d2c2a',
  greenSoft: '#2b3f3c',
  pink: '#ffba9c',
  darkPink: '#ff9079',
  yellow: '#ffbc58',
  orange: '#fea454',
  gray: '#7e8c86',
  cream: '#fff4ec',
}

export type GameCoverSlug = 'santorini' | 'duo-regna' | 'hive'

function SantoriniCover() {
  return (
    <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="santorini-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PALETTE.orange} />
          <stop offset="1" stopColor={PALETTE.pink} />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#santorini-sky)" />
      <circle cx="320" cy="70" r="34" fill={PALETTE.yellow} opacity="0.9" />
      {/* mar */}
      <path
        d="M0 165 Q50 155 100 165 T200 165 T300 165 T400 165 V220 H0Z"
        fill={PALETTE.greenSoft}
      />
      <path
        d="M0 178 Q50 170 100 178 T200 178 T300 178 T400 178"
        stroke={PALETTE.pink}
        strokeOpacity="0.35"
        strokeWidth="2"
        fill="none"
      />
      {/* torres em níveis */}
      <g stroke={PALETTE.green} strokeWidth="3" strokeLinejoin="round">
        <rect
          x="70"
          y="128"
          width="58"
          height="40"
          rx="4"
          fill={PALETTE.cream}
        />
        <rect
          x="150"
          y="100"
          width="62"
          height="68"
          rx="4"
          fill={PALETTE.cream}
        />
        <rect
          x="156"
          y="84"
          width="50"
          height="18"
          rx="3"
          fill={PALETTE.cream}
        />
        <rect
          x="236"
          y="70"
          width="66"
          height="98"
          rx="4"
          fill={PALETTE.cream}
        />
        <rect
          x="242"
          y="54"
          width="54"
          height="18"
          rx="3"
          fill={PALETTE.cream}
        />
        <rect
          x="248"
          y="40"
          width="42"
          height="16"
          rx="3"
          fill={PALETTE.cream}
        />
        <path d="M250 40 Q269 8 288 40Z" fill={PALETTE.green} />
      </g>
      {/* janelas */}
      <g fill={PALETTE.green} opacity="0.75">
        <rect x="90" y="140" width="10" height="14" rx="5" />
        <rect x="172" y="118" width="10" height="16" rx="5" />
        <rect x="258" y="92" width="10" height="16" rx="5" />
        <rect x="276" y="120" width="10" height="16" rx="5" />
      </g>
      {/* peão subindo */}
      <g transform="translate(176 54)">
        <circle
          cx="0"
          cy="0"
          r="9"
          fill={PALETTE.darkPink}
          stroke={PALETTE.green}
          strokeWidth="3"
        />
        <path
          d="M-12 30 Q0 4 12 30Z"
          fill={PALETTE.darkPink}
          stroke={PALETTE.green}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}

function DuoRegnaCover() {
  return (
    <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
      <rect width="400" height="220" fill={PALETTE.green} />
      <g opacity="0.12" fill={PALETTE.pink}>
        <circle cx="40" cy="40" r="3" />
        <circle cx="120" cy="24" r="2" />
        <circle cx="360" cy="34" r="3" />
        <circle cx="300" cy="190" r="2" />
        <circle cx="70" cy="190" r="2" />
      </g>
      {/* carta esquerda */}
      <g transform="rotate(-12 150 115)">
        <rect
          x="100"
          y="45"
          width="100"
          height="140"
          rx="12"
          fill={PALETTE.pink}
          stroke={PALETTE.cream}
          strokeWidth="4"
        />
        <path
          d="M125 125 L132 95 L145 112 L150 88 L155 112 L168 95 L175 125Z"
          fill={PALETTE.green}
        />
        <rect
          x="125"
          y="128"
          width="50"
          height="8"
          rx="2"
          fill={PALETTE.green}
        />
      </g>
      {/* carta direita */}
      <g transform="rotate(12 250 115)">
        <rect
          x="200"
          y="45"
          width="100"
          height="140"
          rx="12"
          fill={PALETTE.yellow}
          stroke={PALETTE.cream}
          strokeWidth="4"
        />
        <path
          d="M225 125 L232 95 L245 112 L250 88 L255 112 L268 95 L275 125Z"
          fill={PALETTE.green}
        />
        <rect
          x="225"
          y="128"
          width="50"
          height="8"
          rx="2"
          fill={PALETTE.green}
        />
      </g>
      {/* dragão estilizado entre os reinos */}
      <g transform="translate(200 40)">
        <path
          d="M-34 6 Q-18 -18 0 4 Q18 -18 34 6 Q18 0 0 16 Q-18 0 -34 6Z"
          fill={PALETTE.orange}
          stroke={PALETTE.cream}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="8" r="3" fill={PALETTE.green} />
      </g>
    </svg>
  )
}

function hexPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 3) * i
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`
  }).join(' ')
}

function HiveCover() {
  const r = 30
  const w = r * 1.5
  const h = r * Math.sqrt(3)
  const tiles: Array<{ col: number; row: number; fill: string }> = [
    { col: 0, row: 0, fill: PALETTE.cream },
    { col: 1, row: -0.5, fill: PALETTE.green },
    { col: 1, row: 0.5, fill: PALETTE.cream },
    { col: 2, row: 0, fill: PALETTE.yellow },
    { col: 3, row: -0.5, fill: PALETTE.green },
    { col: 3, row: 0.5, fill: PALETTE.cream },
    { col: 4, row: 0, fill: PALETTE.green },
    { col: 2, row: 1, fill: PALETTE.green },
    { col: 2, row: -1, fill: PALETTE.cream },
  ]
  const ox = 110
  const oy = 110
  return (
    <svg viewBox="0 0 400 220" className="h-full w-full" aria-hidden="true">
      <rect width="400" height="220" fill={PALETTE.pink} />
      <g opacity="0.25" stroke={PALETTE.darkPink} strokeWidth="2" fill="none">
        <polygon points={hexPoints(30, 30, 22)} />
        <polygon points={hexPoints(370, 190, 26)} />
        <polygon points={hexPoints(360, 40, 14)} />
      </g>
      {tiles.map((tile, i) => {
        const cx = ox + tile.col * w
        const cy = oy + tile.row * h
        return (
          <polygon
            key={i}
            points={hexPoints(cx, cy, r - 2)}
            fill={tile.fill}
            stroke={PALETTE.green}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )
      })}
      {/* abelha rainha no centro */}
      <g transform={`translate(${ox + 2 * w} ${oy})`}>
        <ellipse cx="0" cy="2" rx="11" ry="14" fill={PALETTE.green} />
        <rect x="-11" y="-2" width="22" height="4" fill={PALETTE.yellow} />
        <rect x="-10" y="6" width="20" height="4" fill={PALETTE.yellow} />
        <ellipse
          cx="-10"
          cy="-8"
          rx="7"
          ry="5"
          fill={PALETTE.cream}
          opacity="0.9"
        />
        <ellipse
          cx="10"
          cy="-8"
          rx="7"
          ry="5"
          fill={PALETTE.cream}
          opacity="0.9"
        />
      </g>
      {/* outros insetos (pontos) */}
      <g fill={PALETTE.pink}>
        <circle cx={ox + w} cy={oy - 0.5 * h} r="6" />
        <circle cx={ox + 3 * w} cy={oy - 0.5 * h} r="6" />
        <circle cx={ox + 4 * w} cy={oy} r="6" />
        <circle cx={ox + 2 * w} cy={oy + h} r="6" />
      </g>
      <g fill={PALETTE.green}>
        <circle cx={ox} cy={oy} r="6" />
        <circle cx={ox + w} cy={oy + 0.5 * h} r="6" />
        <circle cx={ox + 3 * w} cy={oy + 0.5 * h} r="6" />
        <circle cx={ox + 2 * w} cy={oy - h} r="6" />
      </g>
    </svg>
  )
}

export default function GameCover({ slug }: { slug: GameCoverSlug }) {
  if (slug === 'santorini') return <SantoriniCover />
  if (slug === 'duo-regna') return <DuoRegnaCover />
  return <HiveCover />
}
