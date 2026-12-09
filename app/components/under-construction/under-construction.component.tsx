import { Link } from 'react-router'
import EnigmasDetectiveFlamingo from '~/components/enigmas-detective-flamingo/enigmas-detective-flamingo.component'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
} from '~/components/ui/ui-styles'

/** Faixa listrada de obra (cores do tema). */
function CautionTape({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`under-construction-tape h-4 w-[140%] shadow-md ${className}`}
    />
  )
}

function Cone({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden="true">
      <path d="M14 6 Q20 0 26 6 L34 40 H6 Z" fill="var(--color-accent)" />
      <path
        d="M11 20 H29 L31 28 H9 Z"
        fill="var(--color-background)"
        opacity="0.9"
      />
      <rect
        x="2"
        y="40"
        width="36"
        height="6"
        rx="2"
        fill="var(--color-accent)"
      />
    </svg>
  )
}

/**
 * Página "Em construção" lúdica, com o flamingo, cones e faixa de obra.
 * Use para seções novas que ainda não estão prontas.
 */
export default function UnderConstruction({
  title,
  teaser,
}: {
  /** Nome da página, exatamente como deve aparecer. */
  title: string
  /** Frase curta sobre o que vem por aí. */
  teaser: string
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-12 sm:py-16">
      <div
        className={`${UI_CARD} relative w-full overflow-hidden px-6 pt-14 pb-10 text-center sm:px-12`}
      >
        <CautionTape className="absolute top-5 -left-[20%] -rotate-3" />

        <p className={`${UI_EYEBROW} mt-6`}>{title}</p>
        <h1 className="font-brand mt-2 text-5xl leading-none tracking-wide sm:text-6xl">
          Em construção
        </h1>
        <p className="text-foreground/80 mt-3 text-lg font-medium">
          Volte em breve!
        </p>

        <div className="relative mx-auto mt-8 flex h-44 w-64 items-end justify-center">
          <Cone className="under-construction-wobble absolute bottom-0 left-2 w-12" />
          <EnigmasDetectiveFlamingo
            variant="plain"
            className="under-construction-bob relative w-24"
          />
          <Cone className="under-construction-wobble absolute right-2 bottom-0 w-12 [animation-delay:400ms]" />
          <span
            aria-hidden="true"
            className="bg-primary text-on-primary absolute top-0 right-6 rotate-12 rounded-xl px-3 py-1 text-xs font-bold shadow-md"
          >
            Psiu!
          </span>
        </div>

        <p className="text-foreground/75 mx-auto mt-6 max-w-md text-sm leading-relaxed sm:text-base">
          {teaser}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" viewTransition className={UI_BUTTON_PRIMARY}>
            Voltar para o início
          </Link>
          <a
            href="https://www.instagram.com/mazeps.br/"
            target="_blank"
            rel="noopener noreferrer"
            className={UI_BUTTON_GHOST}
          >
            Avisar quando sair (Instagram)
          </a>
        </div>
      </div>
    </div>
  )
}
