import { useState } from 'react'
import { data, Form, Link, redirect, useNavigation } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import GameSearchField from '~/components/bepis/game-search-field'
import { TrophyIcon } from '~/components/home/home-icons'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
} from '~/components/ui/ui-styles'
import { bepisWritableYears, groupByDecade, igdbCoverUrl } from '~/lib/bepis'
import { loginUrl } from '~/lib/login-redirect'

const MAX_GAME = 120

export function meta() {
  return [{ title: 'Votação da comunidade · Prêmio B.E.P.I.S. | Mazeps' }]
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const url = new URL(request.url)
  if (!context.currentUser) {
    return redirect(loginUrl(url.pathname + url.search))
  }

  const years = bepisWritableYears()
  const yearParam = Number(url.searchParams.get('ano'))
  const year = years.includes(yearParam) ? yearParam : null

  const myVotes = await context.prisma.bepisCommunityVote.findMany({
    where: { userId: context.currentUser.id },
    select: { year: true, gameName: true, coverImageId: true },
  })

  return {
    years,
    year,
    votedYears: myVotes.map((vote) => vote.year),
    myVote: year
      ? (() => {
          const vote = myVotes.find((item) => item.year === year)
          return vote
            ? {
                gameName: vote.gameName,
                coverUrl: vote.coverImageId
                  ? igdbCoverUrl(vote.coverImageId, 'cover_big')
                  : null,
              }
            : null
        })()
      : null,
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!context.currentUser) return redirect('/login')
  const formData = await request.formData()
  const year = Number(formData.get('year'))
  if (!bepisWritableYears().includes(year)) {
    throw data('Ano inválido', { status: 400 })
  }
  const gameName = String(formData.get('game-0') ?? '')
    .trim()
    .slice(0, MAX_GAME)
  if (!gameName) return { error: 'Escolha o jogo antes de confirmar.' }
  const igdbId = Number(formData.get('igdb-0')) || null
  const coverImageId =
    String(formData.get('cover-0') ?? '')
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 40) || null

  const already = await context.prisma.bepisCommunityVote.findUnique({
    where: {
      year_userId: { year, userId: context.currentUser.id },
    },
    select: { id: true },
  })
  if (already) return { error: `Você já votou em ${year}.` }

  try {
    await context.prisma.bepisCommunityVote.create({
      data: {
        year,
        userId: context.currentUser.id,
        gameName,
        igdbId,
        coverImageId,
      },
    })
  } catch {
    // Dois cliques ao mesmo tempo: o banco só aceita um voto por ano.
    return { error: `Você já votou em ${year}.` }
  }
  return redirect(`/bepis?ano=${year}&ver=comunidade`)
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { years, year, votedYears, myVote } = loaderData
  const navigation = useNavigation()
  const sending = navigation.state === 'submitting'
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/bepis" />
      <header className="mb-8 text-center">
        <p className={UI_EYEBROW}>Prêmio B.E.P.I.S.</p>
        <h1 className="mt-1 text-4xl font-black tracking-tight uppercase sm:text-5xl">
          Votação da comunidade
        </h1>
        <p className="text-foreground/70 mx-auto mt-2 max-w-lg text-sm">
          Qual foi o Jogo do Ano para você? Cada conta vota uma vez por ano, e o
          voto não pode ser trocado depois.
        </p>
      </header>

      {/* Anos */}
      <nav aria-label="Escolha o ano" className="mb-10 space-y-5">
        {groupByDecade(years, (item) => item).map((group) => (
          <div key={group.decade}>
            <p className={`${UI_EYEBROW} mb-2 text-center`}>
              Anos {group.decade}
            </p>
            <ul className="flex flex-wrap justify-center gap-2">
              {group.items.map((item) => {
                const active = item === year
                const voted = votedYears.includes(item)
                return (
                  <li key={item}>
                    <Link
                      to={`?ano=${item}`}
                      preventScrollReset
                      onClick={() => setConfirming(false)}
                      aria-current={active ? 'page' : undefined}
                      aria-label={`${item}${voted ? ', já votou' : ''}`}
                      className={`relative flex w-[3.75rem] items-center justify-center rounded-xl border-2 py-1.5 text-base font-black tracking-tight transition-all hover:-translate-y-0.5 sm:w-16 sm:text-lg ${
                        active
                          ? 'border-accent bg-accent text-on-accent shadow-lg'
                          : 'border-foreground/20 bg-surface hover:border-accent'
                      }`}
                    >
                      {item}
                      {voted && (
                        <span
                          aria-hidden
                          className="bg-foreground ring-background text-background absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[0.6rem] ring-2"
                        >
                          ✓
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        <p className="text-foreground/60 text-center text-xs">
          ✓ = você já votou nesse ano
        </p>
      </nav>

      {!year ? (
        <p className="text-foreground/70 text-center">
          Escolha um ano para votar.
        </p>
      ) : myVote ? (
        <section
          key={year}
          className={`${UI_CARD} home-slide-in p-6 text-center`}
        >
          <p className={UI_EYEBROW}>Seu voto em {year}</p>
          <div className="mt-4 flex flex-col items-center gap-4">
            {myVote.coverUrl ? (
              <img
                src={myVote.coverUrl}
                alt={`Capa de ${myVote.gameName}`}
                className="aspect-[264/374] w-28 rounded-xl object-cover shadow-lg"
              />
            ) : (
              <TrophyIcon className="text-award h-12 w-12" />
            )}
            <p className="text-2xl font-black">{myVote.gameName}</p>
          </div>
          <Link
            to={`/bepis?ano=${year}&ver=comunidade`}
            className={`${UI_BUTTON_GHOST} mt-6`}
          >
            Ver o resultado de {year}
          </Link>
        </section>
      ) : (
        <Form
          method="post"
          key={year}
          className={`${UI_CARD} home-slide-in space-y-5 p-6`}
        >
          <input type="hidden" name="year" value={year} />
          <h2 className="text-center text-2xl font-black">
            Jogo do Ano de {year}
          </h2>
          <GameSearchField
            index={0}
            defaultName=""
            defaultIgdbId={null}
            defaultCoverImageId={null}
            maxLength={MAX_GAME}
            year={year}
          />
          {actionData?.error && (
            <p className="text-error text-sm font-medium">{actionData.error}</p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!confirming ? (
              <button
                type="button"
                className={UI_BUTTON_PRIMARY}
                onClick={() => setConfirming(true)}
              >
                Votar
              </button>
            ) : (
              <>
                <span className="text-sm font-semibold">
                  Confirmar? Depois não dá para trocar.
                </span>
                <button
                  type="submit"
                  className={UI_BUTTON_PRIMARY}
                  disabled={sending}
                >
                  {sending ? 'Enviando…' : 'Sim, confirmar voto'}
                </button>
                <button
                  type="button"
                  className={UI_BUTTON_GHOST}
                  onClick={() => setConfirming(false)}
                >
                  Voltar
                </button>
              </>
            )}
          </div>
        </Form>
      )}
    </div>
  )
}
