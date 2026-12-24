import { useEffect, useLayoutEffect } from 'react'
import { useFetcher } from 'react-router'
import type { Route } from './+types/route'
import Board from '~/components/board/board.component'
import EnigmaSpotlight from '~/components/home/enigma-spotlight'
import HappeningNowCard from '~/components/home/happening-now-card'
import HomeFooter from '~/components/home/home-footer'
import { HeadphonesIcon } from '~/components/home/home-icons'
import HomePopup from '~/components/home/home-popup'
import { HomeSectionHeading, Reveal } from '~/components/home/home-section'
import NextEventsCard from '~/components/home/next-events-card'
import ScrollTrail from '~/components/home/scroll-trail'
import ShortcutsGrid from '~/components/home/shortcuts-grid'
import SupportersMarquee from '~/components/home/supporters-marquee'
import { useHomeReveal } from '~/components/home/use-home-reveal'
import HomeThemeHint from '~/components/home-theme-hint/home-theme-hint.component'
import Title from '~/components/title/title.component'
import { listEnigmaActivity } from '~/lib/enigma-activity.server'
import { loadHomeData } from '~/lib/home-data.server'
import { parseThemeFromCookie, tileIdFromTheme } from '~/lib/theme-preference'

const EMPTY_HOME_DATA: Awaited<ReturnType<typeof loadHomeData>> = {
  openRooms: [],
  liveTournaments: [],
  upcomingEvents: [],
  featuredEnigma: null,
  supporters: [],
}

/** Eventos EM BREVE em que a pessoa já fez pré check-in (nunca quebra a home). */
async function loadPreCheckedInEventIds(
  context: Route.LoaderArgs['context'],
): Promise<number[]> {
  if (!context.currentUser) return []
  try {
    const rows = await context.prisma.eventPreCheckIn.findMany({
      where: { userId: context.currentUser.id },
      select: { eventId: true },
    })
    return rows.map((row) => row.eventId)
  } catch {
    return []
  }
}

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const theme = parseThemeFromCookie(request.headers.get('Cookie'))
  // A home nunca deve quebrar por causa dos blocos dinâmicos.
  const home = await loadHomeData(context.prisma).catch((error: unknown) => {
    console.error('[home] falha ao carregar dados da home', error)
    return EMPTY_HOME_DATA
  })
  return {
    initialSelectedTileId: tileIdFromTheme(theme),
    isLoggedIn: Boolean(context.currentUser),
    seenPopupId: context.currentUser
      ? ((
          await context.prisma.user
            .findUnique({
              where: { id: context.currentUser.id },
              select: { homePopupSeen: true },
            })
            .catch(() => null)
        )?.homePopupSeen ?? null)
      : null,
    // Eventos EM BREVE em que a pessoa já fez pré check-in.
    preCheckedInEventIds: await loadPreCheckedInEventIds(context),
    // Quem está jogando enigmas agora (memória do servidor, sem banco).
    enigmaActivity: listEnigmaActivity(),
    ...home,
  }
}

/** De quanto em quanto tempo a home atualiza quem está jogando enigmas. */
const ENIGMA_ACTIVITY_REFRESH_MS = 60_000

/**
 * Quem está jogando enigmas, atualizado a cada minuto (só com a aba visível)
 * e ao voltar para a aba. Usa uma rota leve, sem recarregar a home inteira.
 */
function useLiveEnigmaActivity<T>(initial: T): T {
  const fetcher = useFetcher<{ enigmaActivity: T }>()
  const { load } = fetcher
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') {
        load('/acontecendo-agora/enigmas')
      }
    }
    const timer = window.setInterval(refresh, ENIGMA_ACTIVITY_REFRESH_MS)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [load])
  return fetcher.data?.enigmaActivity ?? initial
}

/** Fechou o pop-up da home: não mostrar mais para este perfil. */
export const action = async ({ request, context }: Route.ActionArgs) => {
  const formData = await request.formData()
  const popupId = String(formData.get('popupId') ?? '').slice(0, 64)
  if (
    formData.get('intent') === 'dismiss-popup' &&
    popupId &&
    context.currentUser
  ) {
    // Se falhar, só não lembra: a home nunca deve quebrar por causa do pop-up.
    await context.prisma.user
      .update({
        where: { id: context.currentUser.id },
        data: { homePopupSeen: popupId },
      })
      .catch((error: unknown) => {
        console.error('[home] falha ao salvar pop-up visto', error)
      })
  }
  return { ok: true }
}

export default function Route({ loaderData }: Route.ComponentProps) {
  // Home sempre abre no topo (reload, link, etc.) — evita restaurar scroll no meio da página
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [])

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      window.scrollTo(0, 0)
    })
    return () => cancelAnimationFrame(id)
  }, [])

  useHomeReveal()
  const enigmaActivity = useLiveEnigmaActivity(loaderData.enigmaActivity)

  return (
    <>
      <HomePopup
        isLoggedIn={loaderData.isLoggedIn}
        seenPopupId={loaderData.seenPopupId}
      />
      <div className="relative w-full sm:pb-8">
        <HomeThemeHint />
        <div className="mb-5 flex flex-col items-center px-4 sm:mb-6 md:mb-8">
          <Title />
          <p className="text-foreground mt-8 max-w-4xl text-center text-sm leading-snug font-normal tracking-normal text-balance sm:mt-10 sm:text-base md:mt-12 md:text-lg">
            Seu Labirinto Lúdico
          </p>
        </div>
        <div className="px-2 sm:px-4 md:px-6">
          <Board initialSelectedTileId={loaderData.initialSelectedTileId} />
        </div>
      </div>

      <ScrollTrail className="mt-2">
        <div className="relative z-[1] mx-auto flex max-w-5xl flex-col gap-12 px-4 sm:gap-16">
          {/* Apoie + apoiadores */}
          <Reveal data-trail-stop="">
            <div className="py-6 md:py-10">
              <div className="relative">
                <div className="border-on-background/15 relative z-0 overflow-visible rounded-3xl border bg-[color-mix(in_srgb,var(--color-on-background)_5%,var(--color-background))] px-4 py-3 sm:px-6 md:py-2.5 md:pr-[11.5rem] md:pl-8 lg:pr-[12rem]">
                  <p className="font-brand text-center text-2xl leading-tight tracking-wide sm:text-3xl md:max-w-xl md:text-left">
                    Gosta do nosso trabalho? Considere nos apoiar!
                  </p>
                </div>
                {/* Cobre a borda da caixa na região do círculo (fica atrás do botão, na cor do fundo) */}
                <div
                  aria-hidden
                  className="bg-background pointer-events-none absolute z-20 hidden rounded-full md:top-1/2 md:right-4 md:block md:h-[10.95rem] md:w-[10.95rem] md:-translate-y-1/2 lg:right-5 lg:h-[11.7rem] lg:w-[11.7rem]"
                />
                <a
                  href="https://apoia.se/mazeps"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Apoiar o Mazeps no Apoia.se"
                  className="border-primary/45 from-primary/15 to-accent/10 text-on-background ring-background relative z-30 mx-auto mt-4 flex h-32 w-32 flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-gradient-to-br text-center shadow-lg ring-[5px] ring-offset-0 transition-[transform,box-shadow] hover:scale-[1.03] hover:shadow-xl active:scale-[0.98] sm:mt-5 sm:h-36 sm:w-36 md:absolute md:top-1/2 md:right-4 md:mx-0 md:mt-0 md:h-[10.25rem] md:w-[10.25rem] md:-translate-y-1/2 lg:right-5 lg:h-44 lg:w-44"
                >
                  <span className="font-brand text-xl tracking-wide sm:text-2xl md:text-[1.5rem] lg:text-[1.65rem]">
                    Apoie
                  </span>
                  <span className="text-on-background/65 text-[0.6rem] font-semibold tracking-[0.2em] uppercase sm:text-[0.65rem]">
                    Apoia.se
                  </span>
                </a>
              </div>
            </div>
            {/* ESBOÇO: faixa dos apoiadores — vamos refinar depois */}
            <SupportersMarquee names={loaderData.supporters} />
          </Reveal>

          <Reveal data-trail-stop="">
            <NextEventsCard
              events={loaderData.upcomingEvents}
              isLoggedIn={loaderData.isLoggedIn}
              preCheckedInEventIds={loaderData.preCheckedInEventIds}
            />
          </Reveal>

          <Reveal data-trail-stop="" aria-labelledby="home-atalhos">
            <h2 id="home-atalhos" className="sr-only">
              Atalhos
            </h2>
            <ShortcutsGrid isLoggedIn={loaderData.isLoggedIn} />
          </Reveal>

          <Reveal data-trail-stop="">
            <HappeningNowCard
              openRooms={loaderData.openRooms}
              liveTournaments={loaderData.liveTournaments}
              enigmaActivity={enigmaActivity}
            />
          </Reveal>

          <Reveal data-trail-stop="">
            <EnigmaSpotlight enigma={loaderData.featuredEnigma} />
          </Reveal>

          <Reveal
            data-trail-stop=""
            id="podcast"
            className="mx-auto w-full max-w-2xl scroll-mt-6"
          >
            <HomeSectionHeading
              icon={<HeadphonesIcon className="h-5 w-5" />}
              eyebrow="Podcast"
              title="Ouça e faça parte da comunidade"
            />
            <iframe
              title="Podcast do Mazeps no Spotify"
              src="https://open.spotify.com/embed/show/4F5XP0krLmZIWJWxO2hftL?utm_source=generator&theme=0"
              width="100%"
              height="232"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-2xl"
            />
          </Reveal>

          <footer data-trail-stop="">
            <HomeFooter />
          </footer>
        </div>
      </ScrollTrail>
    </>
  )
}
