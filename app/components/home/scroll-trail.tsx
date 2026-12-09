import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Trilha de labirinto que se desenha conforme a pessoa rola a home.
 * Corre pelas margens e cruza de um lado para o outro no espaço entre as seções
 * (cada filho com `data-trail-stop`). Um "peão" acompanha a ponta da linha.
 *
 * Leve: um SVG, um listener de scroll com requestAnimationFrame e um ResizeObserver.
 */

const CORNER_RADIUS = 18
const GUTTER_OFFSET = 22 // distância da linha até a borda do conteúdo
const CONTENT_MAX_WIDTH = 1024 // max-w-5xl
const MIN_EDGE = 7

type Geometry = { width: number; height: number; d: string }

function buildPath(points: Array<[number, number]>, radius: number): string {
  if (points.length < 2) return ''
  let d = `M ${points[0][0]} ${points[0][1]}`
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1]
    const [cx, cy] = points[i]
    const [nx, ny] = points[i + 1]
    const inLen = Math.hypot(cx - px, cy - py)
    const outLen = Math.hypot(nx - cx, ny - cy)
    const r = Math.min(radius, inLen / 2, outLen / 2)
    const ax = cx - ((cx - px) / inLen) * r
    const ay = cy - ((cy - py) / inLen) * r
    const bx = cx + ((nx - cx) / outLen) * r
    const by = cy + ((ny - cy) / outLen) * r
    d += ` L ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}`
  }
  const last = points[points.length - 1]
  d += ` L ${last[0]} ${last[1]}`
  return d
}

function offsetTopWithin(element: HTMLElement, ancestor: HTMLElement): number {
  let top = 0
  let node: HTMLElement | null = element
  while (node && node !== ancestor) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return node === ancestor
    ? top
    : element.getBoundingClientRect().top - ancestor.getBoundingClientRect().top
}

function findScrollParent(element: HTMLElement | null): HTMLElement | null {
  let node = element?.parentElement ?? null
  while (node) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll') return node
    node = node.parentElement
  }
  return null
}

export default function ScrollTrail({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<SVGPathElement>(null)
  const pawnRef = useRef<SVGGElement>(null)
  const totalLengthRef = useRef(0)
  const [geometry, setGeometry] = useState<Geometry | null>(null)

  const measure = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    const width = container.clientWidth
    // offsetHeight não conta o próprio SVG (absoluto); scrollHeight contaria e nunca diminuiria.
    const height = container.offsetHeight
    // offsetTop ignora o deslocamento da animação de entrada (transform).
    const stops = Array.from(
      container.querySelectorAll<HTMLElement>('[data-trail-stop]'),
    ).map((el) => {
      const top = offsetTopWithin(el, container)
      return { top, bottom: top + el.offsetHeight }
    })
    if (stops.length === 0) return

    const contentWidth = Math.min(width - 32, CONTENT_MAX_WIDTH)
    const contentLeft = (width - contentWidth) / 2
    const left = Math.max(MIN_EDGE, contentLeft - GUTTER_OFFSET)
    const right = width - left

    const points: Array<[number, number]> = [[left, 0]]
    let side = left
    for (let i = 0; i < stops.length - 1; i++) {
      const gapY = (stops[i].bottom + stops[i + 1].top) / 2
      points.push([side, gapY])
      side = side === left ? right : left
      points.push([side, gapY])
    }
    points.push([side, height - 4])

    setGeometry({ width, height, d: buildPath(points, CORNER_RADIUS) })
  }, [])

  // Mede ao montar e sempre que o tamanho do conteúdo muda.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    measure()
    const resizeObserver = new ResizeObserver(() => measure())
    resizeObserver.observe(container)
    return () => resizeObserver.disconnect()
  }, [measure])

  // Desenha a linha de acordo com o scroll.
  useEffect(() => {
    const container = containerRef.current
    const progressPath = progressRef.current
    if (!container || !progressPath || !geometry) return

    const total = progressPath.getTotalLength()
    totalLengthRef.current = total
    progressPath.style.strokeDasharray = `${total}`

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let frame = 0
    const update = () => {
      frame = 0
      const rect = container.getBoundingClientRect()
      const viewport = window.innerHeight
      // A ponta acompanha ~70% da altura da tela.
      const reached = viewport * 0.7 - rect.top
      const progress = reduceMotion
        ? 1
        : Math.min(1, Math.max(0, reached / rect.height))
      const drawn = total * progress
      progressPath.style.strokeDashoffset = `${total - drawn}`
      const pawn = pawnRef.current
      if (pawn) {
        const point = progressPath.getPointAtLength(drawn)
        pawn.setAttribute('transform', `translate(${point.x} ${point.y})`)
        pawn.style.opacity = progress > 0.01 && progress < 0.995 ? '1' : '0'
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    const scrollParent = findScrollParent(container)
    scrollParent?.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      scrollParent?.removeEventListener('scroll', schedule)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [geometry])

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {geometry && (
        <svg
          className="text-primary pointer-events-none absolute inset-0 z-0 overflow-visible"
          width={geometry.width}
          height={geometry.height}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          aria-hidden="true"
        >
          {/* Caminho completo, discreto: o "mapa" do labirinto */}
          <path
            d={geometry.d}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.18"
            strokeWidth="2"
            strokeDasharray="4 10"
            strokeLinecap="round"
          />
          {/* Parte já percorrida */}
          <path
            ref={progressRef}
            d={geometry.d}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Peão na ponta da linha */}
          <g ref={pawnRef} style={{ transition: 'opacity 200ms' }}>
            <circle
              r="9"
              fill="var(--color-background)"
              stroke="currentColor"
              strokeWidth="3"
            />
            <circle r="3.5" fill="currentColor" />
          </g>
        </svg>
      )}
      {children}
    </div>
  )
}
