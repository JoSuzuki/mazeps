/**
 * Padrão visual do Mazeps — classes compartilhadas.
 * Use estas constantes em vez de reinventar estilos página a página.
 * Regras completas em docs/PADRAO-VISUAL.md.
 */

/** Card padrão (seções, blocos de conteúdo). */
export const UI_CARD =
  'rounded-3xl border border-foreground/15 bg-surface shadow-[0_10px_30px_-18px_rgba(0,0,0,0.45)]'

/** Item dentro de um card (linha de lista, sub-bloco). */
export const UI_CARD_ITEM =
  'rounded-2xl border border-foreground/15 bg-background'

/** Botão principal (ação mais importante da tela). */
export const UI_BUTTON_PRIMARY =
  'inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-transform hover:scale-[1.03] active:scale-[0.98] motion-reduce:transform-none'

/** Botão secundário (contorno). */
export const UI_BUTTON_GHOST =
  'inline-flex items-center justify-center gap-2 rounded-full border border-foreground/25 px-5 py-2.5 text-sm font-medium transition-colors hover:border-foreground/50 hover:bg-foreground/5'

/** Etiqueta pequena (status, tipo). */
export const UI_CHIP =
  'inline-flex items-center gap-1 rounded-full border border-foreground/20 px-2.5 py-0.5 text-xs font-medium'

/** Etiqueta de destaque (contagem regressiva, "novo"). */
export const UI_CHIP_ACCENT =
  'inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold text-on-accent'

/** Quadrado com ícone (cabeçalho de seção, atalhos). */
export const UI_ICON_BADGE =
  'flex shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-sm'

/** Título de página. */
export const UI_PAGE_TITLE = 'font-brand text-4xl tracking-wide sm:text-5xl'

/** Título de seção. */
export const UI_SECTION_TITLE =
  'font-brand text-2xl leading-tight tracking-wide sm:text-3xl'

/** Texto pequeno acima de títulos. */
export const UI_EYEBROW =
  'text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-foreground/60'

/** Campo de formulário. */
export const UI_INPUT =
  'w-full rounded-xl border border-foreground/25 bg-surface px-3 py-2 text-foreground placeholder:text-foreground/40 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30'

/**
 * Campo de envio de arquivo. O reset do Tailwind tira a borda e o fundo do
 * botão "Escolher arquivo"; aqui ele volta a parecer um botão.
 */
export const UI_FILE_INPUT =
  'block w-full text-sm text-foreground/70 file:mr-3 file:cursor-pointer file:rounded-full file:border-2 file:border-primary/50 file:bg-primary/15 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-foreground file:transition-colors hover:file:border-primary hover:file:bg-primary/25'
