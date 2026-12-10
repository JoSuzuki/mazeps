import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  UI_BUTTON_GHOST,
  UI_CARD,
  UI_CARD_ITEM,
  UI_EYEBROW,
} from '~/components/ui/ui-styles'

function BookIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  )
}

/**
 * Botão "Regras" que abre um painel pequeno por cima do jogo.
 * Fecha no ×, clicando fora ou com Esc. Feito para telas de jogo em tela cheia.
 */
export function RulesPopover({
  title,
  children,
  className = '',
}: {
  title: string
  children: ReactNode
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={title}
          className={`${UI_CARD} absolute bottom-full left-0 mb-3 max-h-[65vh] w-[min(22rem,calc(100vw-5rem))] overflow-y-auto p-5 text-sm`}
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <p className={UI_EYEBROW}>{title}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar regras"
              className="text-foreground/60 hover:text-foreground -mt-1 -mr-1 rounded-full px-2 text-lg leading-none"
            >
              ×
            </button>
          </div>
          {children}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        className={`${UI_BUTTON_GHOST} bg-surface shadow-sm`}
      >
        <BookIcon className="h-4 w-4" />
        Regras
      </button>
    </div>
  )
}

/** Lembrete de regras recolhível, dentro da página. */
export function RulesDetails({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <details className={`${UI_CARD_ITEM} group p-4 text-sm`}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <BookIcon className="h-4 w-4" />
          {title}
        </span>
        <span
          aria-hidden
          className="text-foreground/50 transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  )
}

/** Lista de regras curtas. */
export function RulesList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="text-foreground/85 space-y-2 leading-relaxed">
      {items.map((item, index) => (
        <li key={index} className="flex gap-2">
          <span aria-hidden className="text-accent mt-0.5 shrink-0">
            •
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}
