import { useEffect, useState } from 'react'
import {
  ALLOWED_UI_THEMES,
  persistUiTheme,
  readCurrentUiTheme,
  UI_THEME_CHANGE_EVENT,
  type UiTheme,
} from '~/lib/theme-preference'

const THEME_LABEL: Record<UiTheme, string> = {
  flamingo: 'Flamingo (verde e rosa)',
  pegasus: 'Pégaso (preto e branco)',
  golden: 'Fênix (vinho e âmbar)',
}

/**
 * Três bolinhas no menu, uma por tema: cada uma mostra o fundo e a cor do
 * texto daquele tema. Clicar troca o tema na hora, em qualquer página.
 */
export default function ThemeSwitcher({
  className = '',
}: {
  className?: string
}) {
  const [current, setCurrent] = useState<UiTheme | null>(null)

  useEffect(() => {
    setCurrent(readCurrentUiTheme())
    const onChange = (event: Event) =>
      setCurrent((event as CustomEvent<UiTheme>).detail)
    window.addEventListener(UI_THEME_CHANGE_EVENT, onChange)
    return () => window.removeEventListener(UI_THEME_CHANGE_EVENT, onChange)
  }, [])

  return (
    <div
      role="radiogroup"
      aria-label="Cor do site"
      className={`flex items-center gap-1 ${className}`}
    >
      {ALLOWED_UI_THEMES.map((theme) => {
        const active = theme === current
        return (
          <button
            key={theme}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={THEME_LABEL[theme]}
            title={THEME_LABEL[theme]}
            onClick={() => persistUiTheme(theme)}
            className="group flex h-7 w-7 items-center justify-center rounded-full"
          >
            <span
              aria-hidden
              className={`block h-[1.15rem] w-[1.15rem] rounded-full border transition-transform group-hover:scale-110 ${
                active
                  ? 'border-foreground ring-foreground ring-offset-background scale-110 ring-2 ring-offset-2'
                  : 'border-foreground/40'
              }`}
              style={{
                background: `linear-gradient(135deg, var(--swatch-${theme}-bg) 50%, var(--swatch-${theme}-fg) 50%)`,
              }}
            />
          </button>
        )
      })}
    </div>
  )
}
