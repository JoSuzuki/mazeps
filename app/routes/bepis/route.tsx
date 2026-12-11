import { data, Form, Link, useSearchParams } from 'react-router'
import type { Route } from './+types/route'
import { TrophyIcon } from '~/components/home/home-icons'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_CARD_ITEM,
  UI_EYEBROW,
} from '~/components/ui/ui-styles'
import { getAvatarUrl } from '~/lib/avatar'
import {
  categoryOrder,
  groupByDecade,
  igdbCoverUrl,
  splitHonorableMentions,
} from '~/lib/bepis'
import { getBepisAccess } from '~/lib/bepis-access.server'

export function meta() {
  return [
    { title: 'Prêmio B.E.P.I.S. | Mazeps' },
    {
      name: 'description',
      content:
        'Prêmio B.E.P.I.S.: a premiação anual de videogames dos críticos do Mazeps.',
    },
  ]
}

export async function loader({ context }: Route.LoaderArgs) {
  const access = await getBepisAccess(context.prisma, context.currentUser)

  // Só entram críticas publicadas, com pelo menos um jogo, e não ocultadas
  // (o admin também vê as ocultadas, para poder mostrá-las de novo).
  const reviews = await context.prisma.bepisReview.findMany({
    where: {
      published: true,
      picks: { some: { gameName: { not: '' } } },
      ...(access.isAdmin ? {} : { hidden: false }),
    },
    orderBy: [{ year: 'desc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      year: true,
      hidden: true,
      critic: {
        select: { nickname: true, name: true, avatarUrl: true, email: true },
      },
      picks: {
        select: {
          category: true,
          gameName: true,
          comment: true,
          honorableMentions: true,
          coverImageId: true,
        },
      },
    },
  })

  const byYear = new Map<
    number,
    Array<{
      reviewId: number
      hidden: boolean
      nickname: string
      name: string
      avatarUrl: string
      picks: Array<{
        category: string
        gameName: string
        comment: string | null
        honorableMentions: string[]
        coverUrl: string | null
      }>
    }>
  >()
  for (const review of reviews) {
    const list = byYear.get(review.year) ?? []
    list.push({
      reviewId: review.id,
      hidden: review.hidden,
      nickname: review.critic.nickname,
      name: review.critic.name,
      avatarUrl: getAvatarUrl(review.critic.avatarUrl, review.critic.email, 96),
      picks: review.picks
        .filter((pick) => pick.gameName.trim())
        .sort((a, b) => categoryOrder(a.category) - categoryOrder(b.category))
        .map((pick) => ({
          category: pick.category,
          gameName: pick.gameName,
          comment: pick.comment,
          honorableMentions: splitHonorableMentions(pick.honorableMentions),
          coverUrl: pick.coverImageId ? igdbCoverUrl(pick.coverImageId) : null,
        })),
    })
    byYear.set(review.year, list)
  }

  return {
    editions: [...byYear.entries()].map(([year, critics]) => ({
      year,
      critics,
    })),
    canWrite: access.canWrite,
    isAdmin: access.isAdmin,
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  const formData = await request.formData()

  const access = await getBepisAccess(context.prisma, context.currentUser)
  if (!access.isAdmin) {
    throw data('Sem permissão', { status: 403 })
  }
  if (formData.get('intent') !== 'toggle-hidden') {
    throw data('Ação inválida', { status: 400 })
  }
  const reviewId = Number(formData.get('reviewId'))
  const review = await context.prisma.bepisReview.findUnique({
    where: { id: reviewId },
    select: { hidden: true },
  })
  if (!review) throw data('Crítica não encontrada', { status: 404 })
  await context.prisma.bepisReview.update({
    where: { id: reviewId },
    data: { hidden: !review.hidden },
  })
  return { ok: true }
}

/** Troféu com brilho, usado no topo da página. */
function BepisTrophy({ compact }: { compact: boolean }) {
  return (
    <div
      className={`relative mx-auto flex items-center justify-center transition-all duration-500 ${
        compact ? 'h-16 w-16' : 'h-28 w-28 sm:h-32 sm:w-32'
      }`}
    >
      <div
        aria-hidden="true"
        className="bepis-glow absolute inset-0 rounded-full"
      />
      <span
        aria-hidden="true"
        className="bepis-sparkle text-accent absolute -top-2 -left-3 text-xl"
      >
        ✦
      </span>
      <span
        aria-hidden="true"
        className="bepis-sparkle text-accent absolute -right-2 bottom-1 text-sm [animation-delay:700ms]"
      >
        ✦
      </span>
      <TrophyIcon
        className={`text-accent relative drop-shadow-lg transition-all duration-500 ${
          compact ? 'h-9 w-9' : 'h-16 w-16 sm:h-20 sm:w-20'
        }`}
      />
    </div>
  )
}

function Avatar({ src, size }: { src: string; size: 'sm' | 'lg' }) {
  const dimension = size === 'lg' ? 'h-20 w-20' : 'h-10 w-10'
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      className={`${dimension} bg-surface shrink-0 rounded-full object-cover`}
    />
  )
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { editions, canWrite, isAdmin } = loaderData
  const [searchParams] = useSearchParams()
  const edition = editions.find(
    (item) => String(item.year) === searchParams.get('ano'),
  )
  // Poucos anos: cartões grandes. Muitos: botões menores, agrupados por década.
  const showDecades = editions.length > 6
  const yearSize = edition
    ? 'rounded-full px-5 py-1.5 text-lg'
    : editions.length <= 4
      ? 'rounded-3xl px-9 py-5 text-4xl shadow-lg sm:px-12 sm:text-5xl'
      : editions.length <= 8
        ? 'rounded-2xl px-6 py-3 text-3xl shadow-md sm:px-8'
        : 'rounded-xl px-4 py-2 text-2xl shadow-sm'
  const critic = edition?.critics.find(
    (item) => item.nickname === searchParams.get('critico'),
  )

  return (
    <div className="relative mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      {/* Holofote de fundo */}
      <div
        aria-hidden="true"
        className="bepis-spotlight pointer-events-none absolute inset-x-0 top-0 h-96"
      />

      {canWrite && (
        <div className="relative mb-4 flex justify-end">
          <Link to="/bepis/editar" viewTransition className={UI_BUTTON_GHOST}>
            ✎ Minhas críticas
          </Link>
        </div>
      )}

      {/* Abertura */}
      <header
        className={`relative text-center transition-all duration-500 ${
          edition ? 'mb-8' : 'mt-6 mb-12 sm:mt-12'
        }`}
      >
        <BepisTrophy compact={Boolean(edition)} />
        <h1
          className={`mt-4 leading-none font-black tracking-[0.08em] uppercase transition-all duration-500 ${
            edition ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-7xl'
          }`}
        >
          Prêmio B.E.P.I.S.
        </h1>
      </header>

      {editions.length === 0 ? (
        <p className="text-foreground/70 relative text-center">
          Os primeiros vencedores serão revelados aqui em breve.
        </p>
      ) : (
        /* 1. Anos (só os que têm alguma crítica publicada) */
        <nav aria-label="Escolha o ano" className="relative">
          {!edition && (
            <p className="mb-5 text-center text-sm font-bold tracking-[0.2em] uppercase">
              Escolha o ano
            </p>
          )}
          <div className="space-y-5">
            {groupByDecade(editions, (item) => item.year).map((group) => (
              <div key={group.decade}>
                {showDecades && (
                  <p className={`${UI_EYEBROW} mb-2 text-center`}>
                    Anos {group.decade}
                  </p>
                )}
                <ul
                  className={`flex flex-wrap justify-center ${edition ? 'gap-2' : 'gap-3'}`}
                >
                  {group.items.map((item) => {
                    const active = item.year === edition?.year
                    return (
                      <li key={item.year}>
                        <Link
                          to={`?ano=${item.year}`}
                          preventScrollReset
                          aria-current={active ? 'page' : undefined}
                          className={`block border-2 text-center font-black tracking-tight transition-all hover:-translate-y-0.5 ${yearSize} ${
                            active
                              ? 'border-accent bg-accent text-on-accent shadow-lg'
                              : 'border-foreground/20 bg-surface hover:border-accent'
                          }`}
                        >
                          {item.year}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      )}

      {/* 2. Críticos (só quem publicou crítica naquele ano) */}
      {edition && (
        <section key={edition.year} className="home-slide-in relative mt-8">
          <ul className="flex flex-wrap justify-center gap-3">
            {edition.critics.map((item) => {
              const active = item.nickname === critic?.nickname
              return (
                <li key={item.reviewId}>
                  <Link
                    to={`?ano=${edition.year}&critico=${encodeURIComponent(item.nickname)}`}
                    preventScrollReset
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-full border-2 py-1.5 pr-5 pl-1.5 transition-all hover:-translate-y-0.5 ${
                      active
                        ? 'border-primary bg-primary text-on-primary shadow-lg'
                        : 'border-foreground/20 bg-surface hover:border-primary'
                    } ${item.hidden ? 'opacity-60' : ''}`}
                  >
                    <Avatar src={item.avatarUrl} size="sm" />
                    <span className="text-sm font-extrabold">
                      {item.nickname}
                      {item.hidden && (
                        <span className="ml-1 font-medium">(oculta)</span>
                      )}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {/* 3. Escolhas do crítico */}
      {edition && critic && (
        <section
          key={`${edition.year}-${critic.reviewId}`}
          className="home-slide-in relative mt-12"
        >
          <div
            className={`${UI_CARD} mb-6 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <Avatar src={critic.avatarUrl} size="lg" />
              <div className="min-w-0">
                <p className={UI_EYEBROW}>Prêmio B.E.P.I.S. {edition.year}</p>
                <h2 className="text-2xl leading-tight font-black sm:text-3xl">
                  As escolhas de {critic.nickname}
                </h2>
                {critic.hidden && (
                  <p className="bg-warning text-on-warning mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold">
                    Oculta: só admins estão vendo
                  </p>
                )}
              </div>
            </div>
            {isAdmin && (
              <Form method="post" className="shrink-0">
                <input type="hidden" name="intent" value="toggle-hidden" />
                <input type="hidden" name="reviewId" value={critic.reviewId} />
                <button
                  type="submit"
                  className={
                    critic.hidden ? UI_BUTTON_PRIMARY : UI_BUTTON_GHOST
                  }
                >
                  {critic.hidden ? 'Mostrar crítica' : 'Ocultar crítica'}
                </button>
              </Form>
            )}
          </div>

          <ul className="grid gap-4 sm:grid-cols-2">
            {critic.picks.map((pick, index) => {
              const isFeatured = index === 0 && pick.category === 'Jogo do Ano'
              // Sem comentário nem menções: o nome do jogo cresce e ocupa o card.
              const titleOnly =
                !pick.comment && pick.honorableMentions.length === 0
              const longName = pick.gameName.length > 24
              const titleSize = titleOnly
                ? isFeatured
                  ? longName
                    ? 'text-3xl sm:text-5xl'
                    : 'text-4xl sm:text-6xl'
                  : longName
                    ? 'text-xl sm:text-2xl'
                    : 'text-2xl sm:text-3xl'
                : isFeatured
                  ? 'text-3xl sm:text-4xl'
                  : 'text-xl'
              return (
                <li
                  key={pick.category}
                  className={`${UI_CARD} relative overflow-hidden p-5 ${
                    isFeatured ? 'ring-accent ring-2 sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {pick.coverUrl ? (
                      <img
                        src={pick.coverUrl}
                        alt={`Capa de ${pick.gameName}`}
                        loading="lazy"
                        width={264}
                        height={374}
                        className={`shrink-0 rounded-xl object-cover shadow-lg ${
                          isFeatured ? 'w-28 sm:w-36' : 'w-20'
                        } aspect-[264/374]`}
                      />
                    ) : (
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isFeatured
                            ? 'bg-accent text-on-accent'
                            : 'bg-foreground/10 text-foreground'
                        }`}
                      >
                        <TrophyIcon className="h-5 w-5" />
                      </span>
                    )}
                    <div
                      className={`min-w-0 flex-1 ${titleOnly && pick.coverUrl ? 'self-center' : ''}`}
                    >
                      <p className="text-award flex items-center gap-1.5 text-sm font-extrabold tracking-[0.14em] uppercase">
                        <TrophyIcon className="h-4 w-4 shrink-0" />
                        {pick.category}
                      </p>
                      <p
                        className={`mt-1.5 leading-[1.05] font-extrabold break-words ${titleSize}`}
                      >
                        {pick.gameName}
                      </p>
                      {pick.comment && (
                        <p className="text-foreground/80 mt-2 text-sm leading-relaxed whitespace-pre-line">
                          “{pick.comment}”
                        </p>
                      )}
                      {pick.honorableMentions.length > 0 && (
                        <div className="mt-3">
                          <p className="text-foreground/60 mb-1.5 text-[0.65rem] font-bold tracking-widest uppercase">
                            Menções honrosas
                          </p>
                          <ul className="flex flex-wrap gap-1.5">
                            {pick.honorableMentions.map((mention) => (
                              <li
                                key={mention}
                                className={`${UI_CARD_ITEM} text-foreground/75 px-2.5 py-0.5 text-xs`}
                              >
                                {mention}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          {critic.picks.some((pick) => pick.coverUrl) && (
            <p className="text-foreground/45 mt-8 text-center text-xs">
              Capas de jogos:{' '}
              <a
                href="https://www.igdb.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground/70 underline underline-offset-2"
              >
                IGDB.com
              </a>
            </p>
          )}
        </section>
      )}
    </div>
  )
}
