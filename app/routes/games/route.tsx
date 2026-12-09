import type { Route } from './+types/route'
import Center from '~/components/center/center.component'
import GameCover from '~/components/game-cover/game-cover.component'
import type { GameCoverSlug } from '~/components/game-cover/game-cover.component'
import Link from '~/components/link/link.component'
import {
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_CHIP,
  UI_EYEBROW,
  UI_PAGE_TITLE,
} from '~/components/ui/ui-styles'

const GAMES = [
  {
    slug: 'santorini',
    name: 'Santorini',
    description:
      'Estratégia na Grécia antiga: construa torres e seja o primeiro a subir ao terceiro andar.',
    players: '2 jogadores',
    duration: '~15 min',
    href: '/games/santorini/rooms/index',
    badge: 'Online',
  },
  {
    slug: 'duo-regna',
    name: 'Duo Regna',
    description:
      'Cartas de Reiner Knizia: dois reinos disputam dragões com jogadas simultâneas.',
    players: '2 jogadores',
    duration: '~10 min',
    href: '/games/duo-regna/rooms/index',
    badge: 'Online',
  },
  {
    slug: 'hive',
    name: 'HIVE',
    description:
      'Mova insetos em peças hexagonais e cerque a abelha rainha do adversário.',
    players: '2 jogadores',
    duration: '~20 min',
    badge: 'Em breve',
  },
]

export default function Route({}: Route.ComponentProps) {
  return (
    <>
      <Center>
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          <header className="mb-10 text-center">
            <h1 className={UI_PAGE_TITLE}>Jogos</h1>
            <p className={`${UI_EYEBROW} mt-2`}>
              Jogue online com a comunidade Mazeps
            </p>
          </header>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {GAMES.map((game) => {
              const comingSoon = game.badge === 'Em breve'
              const inner = (
                <>
                  <div className="relative aspect-[20/11] overflow-hidden">
                    <div
                      className={`h-full w-full transition-transform duration-500 ${
                        comingSoon ? 'grayscale-[60%]' : 'group-hover:scale-105'
                      }`}
                    >
                      <GameCover slug={game.slug as GameCoverSlug} />
                    </div>
                    <span
                      className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-bold shadow-md ${
                        comingSoon
                          ? 'bg-background text-foreground'
                          : 'bg-accent text-on-accent'
                      }`}
                    >
                      {game.badge}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="font-brand text-2xl tracking-wide">
                      {game.name}
                    </h2>
                    <p className="text-foreground/70 mt-1.5 text-sm leading-relaxed">
                      {game.description}
                    </p>
                    <div className="mt-4 mb-6 flex flex-wrap gap-2">
                      <span className={UI_CHIP}>👥 {game.players}</span>
                      <span className={UI_CHIP}>⏱ {game.duration}</span>
                    </div>
                    {comingSoon ? (
                      <p className="text-foreground/50 mt-auto py-2.5 text-center text-sm font-medium">
                        Em breve…
                      </p>
                    ) : (
                      <span className={`${UI_BUTTON_PRIMARY} mt-auto w-full`}>
                        Jogar
                        <span
                          className="transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        >
                          →
                        </span>
                      </span>
                    )}
                  </div>
                </>
              )

              const cardClass = `${UI_CARD} group flex flex-col overflow-hidden`
              return comingSoon ? (
                <div key={game.slug} className={`${cardClass} opacity-80`}>
                  {inner}
                </div>
              ) : (
                <Link
                  key={game.slug}
                  to={game.href!}
                  viewTransition
                  className={`${cardClass} transition-[transform,box-shadow] hover:-translate-y-1 hover:no-underline hover:shadow-xl`}
                >
                  {inner}
                </Link>
              )
            })}
          </div>

          <p className="text-foreground/50 mt-10 text-center text-sm">
            Mais jogos em breve.
          </p>
        </div>
      </Center>
    </>
  )
}
