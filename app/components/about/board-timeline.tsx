import { useEffect, useRef, useState } from 'react'

export type TimelineStop = {
  /** Texto curto da casa (ex.: ano). */
  label: string
  title: string
  paragraphs: string[]
  /** Casa final do tabuleiro. */
  finish?: boolean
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

/**
 * Linha do tempo em casas de tabuleiro: um peão desce pela trilha conforme a
 * pessoa rola, e cada casa "acende" quando o peão chega nela.
 */
export default function BoardTimeline({ stops }: { stops: TimelineStop[] }) {
  const containerRef = useRef<HTMLOListElement>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    let frame = 0
    const update = () => {
      frame = 0
      if (reduceMotion) return setProgress(1)
      const rect = container.getBoundingClientRect()
      const reached = window.innerHeight * 0.6 - rect.top
      setProgress(Math.min(1, Math.max(0, reached / rect.height)))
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
  }, [])

  return (
    <ol ref={containerRef} className="relative space-y-10 pl-16 sm:pl-20">
      {/* Trilha */}
      <div
        aria-hidden="true"
        className="border-foreground/25 absolute top-2 bottom-2 left-[1.6rem] border-l-[3px] border-dashed sm:left-[2.1rem]"
      />
      <div
        aria-hidden="true"
        className="bg-primary absolute top-2 left-[1.5rem] w-[5px] rounded-full transition-[height] duration-150 sm:left-[2rem]"
        style={{ height: `calc((100% - 1rem) * ${progress})` }}
      />
      {/* Peão */}
      <div
        aria-hidden="true"
        className="absolute left-[1.75rem] z-10 -translate-x-1/2 transition-[top] duration-150 sm:left-[2.25rem]"
        style={{ top: `calc((100% - 1rem) * ${progress} - 0.5rem)` }}
      >
        <svg viewBox="0 0 24 32" className="h-9 w-7 drop-shadow-md">
          <circle
            cx="12"
            cy="7"
            r="6"
            fill="var(--color-accent)"
            stroke="var(--color-background)"
            strokeWidth="2"
          />
          <path
            d="M4 30 Q12 6 20 30 Z"
            fill="var(--color-accent)"
            stroke="var(--color-background)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {stops.map((stop, index) => {
        const reached =
          progress >= (index + 0.15) / stops.length || progress >= 0.999
        return (
          <li key={stop.label} className="relative">
            {/* Casa do tabuleiro */}
            <div
              className={`absolute top-0 -left-16 flex h-12 w-12 items-center justify-center rounded-xl border-2 text-center transition-all duration-500 sm:-left-20 sm:h-14 sm:w-14 ${
                reached
                  ? 'border-primary bg-primary text-on-primary scale-100 rotate-0 shadow-lg'
                  : 'border-foreground/25 bg-surface text-foreground/60 scale-90 -rotate-6'
              }`}
            >
              {stop.finish ? (
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              ) : (
                <span className="font-brand text-xl leading-none">
                  {index + 1}
                </span>
              )}
            </div>
            <div
              className={`rounded-3xl border p-5 transition-colors duration-500 sm:p-6 ${
                reached
                  ? 'border-primary/50 bg-surface'
                  : 'border-foreground/10 bg-transparent'
              }`}
            >
              <p className="text-foreground/60 text-xs font-semibold tracking-[0.2em] uppercase">
                {stop.label}
              </p>
              <h3 className="font-brand mt-1 text-2xl tracking-wide sm:text-3xl">
                {stop.title}
              </h3>
              <div className="mt-3 space-y-3">
                {stop.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph.slice(0, 24)}
                    className="text-foreground/75 leading-relaxed"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
