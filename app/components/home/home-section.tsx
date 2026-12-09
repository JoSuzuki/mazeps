import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
} from '~/components/ui/ui-styles'

/**
 * Padrões visuais da home: um só estilo de card e de título de seção.
 * Mude aqui para alterar todos os blocos de uma vez.
 */
export const HOME_CARD_CLASS = UI_CARD
export const HOME_PILL_BUTTON_CLASS = UI_BUTTON_PRIMARY
export const HOME_GHOST_BUTTON_CLASS = UI_BUTTON_GHOST

export function HomeSectionHeading({
  icon,
  eyebrow,
  title,
  className = '',
}: {
  icon?: React.ReactNode
  eyebrow?: string
  title: string
  className?: string
}) {
  return (
    <div className={`mb-4 flex items-center gap-3 sm:mb-5 ${className}`}>
      {icon && (
        <span className="bg-primary text-on-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-on-background/60 text-[0.7rem] font-semibold tracking-[0.2em] uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="font-brand text-2xl leading-tight tracking-wide sm:text-3xl">
          {title}
        </h2>
      </div>
    </div>
  )
}

/** Bloco que aparece suavemente ao entrar na tela (ver `useHomeReveal`). */
export function Reveal({
  children,
  className = '',
  delay = 0,
  as: Tag = 'section',
  ...rest
}: {
  children: React.ReactNode
  className?: string
  /** atraso em ms, para efeito cascata */
  delay?: number
  as?: 'section' | 'div' | 'footer'
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      data-reveal=""
      className={className}
      style={
        delay
          ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties)
          : undefined
      }
      {...rest}
    >
      {children}
    </Tag>
  )
}
