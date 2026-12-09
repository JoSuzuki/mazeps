import { Link } from 'react-router'
import { ArrowRightIcon, CrownIcon, PuzzleIcon } from './home-icons'
import {
  HOME_CARD_CLASS,
  HOME_GHOST_BUTTON_CLASS,
  HOME_PILL_BUTTON_CLASS,
} from './home-section'
import {
  EnigmaCardSymbolIcon,
  parseEnigmaCardSymbol,
} from '~/components/enigma-card-symbol/enigma-card-symbol.component'
import type { HomeFeaturedEnigma } from '~/lib/home-data.server'

/** Destaque do Enigmazeps na home, com atalho para jogar e para o Hall da Fama. */
export default function EnigmaSpotlight({
  enigma,
}: {
  enigma: HomeFeaturedEnigma | null
}) {
  return (
    <div className={`${HOME_CARD_CLASS} relative overflow-hidden`}>
      <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
        {/* Selo do enigma */}
        <div className="relative mx-auto flex h-36 w-36 items-center justify-center sm:h-44 sm:w-44">
          <div
            aria-hidden="true"
            className="home-spin-slow border-primary/50 absolute inset-0 rounded-full border-2 border-dashed"
          />
          <div className="bg-primary text-on-primary flex h-28 w-28 items-center justify-center rounded-full shadow-lg sm:h-32 sm:w-32">
            {enigma ? (
              <EnigmaCardSymbolIcon
                symbol={parseEnigmaCardSymbol(enigma.cardSymbol)}
              />
            ) : (
              <PuzzleIcon className="h-14 w-14" />
            )}
          </div>
          <span
            aria-hidden="true"
            className="bg-accent text-on-accent absolute -top-1 -right-1 flex h-11 w-11 rotate-12 items-center justify-center rounded-full text-2xl font-black shadow-md"
          >
            ?
          </span>
        </div>

        <div className="text-center md:text-left">
          <p className="text-on-background/60 text-[0.7rem] font-semibold tracking-[0.2em] uppercase">
            Enigmazeps
          </p>
          <h2 className="font-brand mt-1 text-3xl leading-tight tracking-wide sm:text-4xl">
            Venha se aventurar nos nossos enigmas!
          </h2>
          <p className="text-on-background/75 mt-2 text-sm sm:text-base">
            Pistas, charadas e um labirinto de fases esperando por você.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
            <Link
              to={enigma ? `/enigmas/${enigma.slug}` : '/enigmas'}
              className={HOME_PILL_BUTTON_CLASS}
            >
              <PuzzleIcon className="h-4 w-4" />
              {enigma ? 'Jogar agora' : 'Ver enigmas'}
            </Link>
            <Link to="/enigmas/halldafama" className={HOME_GHOST_BUTTON_CLASS}>
              <CrownIcon className="h-4 w-4" />
              Hall da Fama
            </Link>
            {enigma && enigma.totalPublished > 1 && (
              <Link
                to="/enigmas"
                className="text-on-background/70 hover:text-on-background inline-flex items-center gap-1 px-2 text-sm font-medium underline-offset-4 hover:underline"
              >
                +{enigma.totalPublished - 1} enigma
                {enigma.totalPublished - 1 > 1 ? 's' : ''}
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
