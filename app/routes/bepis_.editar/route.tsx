import { data, Form, Link, redirect, useNavigation } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import GameSearchField from '~/components/bepis/game-search-field'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
  UI_INPUT,
} from '~/components/ui/ui-styles'
import {
  BEPIS_CATEGORIES,
  bepisWritableYears,
  groupByDecade,
} from '~/lib/bepis'
import { getBepisAccess } from '~/lib/bepis-access.server'

export function meta() {
  return [{ title: 'Minhas críticas | Prêmio B.E.P.I.S. | Mazeps' }]
}

const MAX_GAME = 120
const MAX_TEXT = 2000

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')
  const access = await getBepisAccess(context.prisma, context.currentUser)
  if (!access.canWrite) return redirect('/bepis')

  const years = bepisWritableYears()
  const url = new URL(request.url)
  const yearParam = Number(url.searchParams.get('ano'))
  const year = years.includes(yearParam) ? yearParam : null

  // Admin+ pode escrever pela conta de outro crítico (?como=id).
  const isOwner = Boolean(context.currentUser.isOwner)
  const critics = isOwner
    ? await context.prisma.user.findMany({
        where: { OR: [{ isCritic: true }, { id: context.currentUser.id }] },
        orderBy: { nickname: 'asc' },
        select: { id: true, nickname: true },
      })
    : []
  const asParam = Number(url.searchParams.get('como'))
  const actingAs =
    isOwner && critics.some((critic) => critic.id === asParam)
      ? critics.find((critic) => critic.id === asParam)!
      : null
  const criticId = actingAs?.id ?? context.currentUser.id

  const myReviews = await context.prisma.bepisReview.findMany({
    where: { criticId },
    select: {
      year: true,
      published: true,
      hidden: true,
      picks: {
        select: {
          category: true,
          gameName: true,
          comment: true,
          honorableMentions: true,
          igdbId: true,
          coverImageId: true,
        },
      },
    },
  })

  return {
    years,
    year,
    critics,
    selfId: context.currentUser.id,
    actingAs:
      actingAs && actingAs.id !== context.currentUser.id ? actingAs : null,
    statusByYear: Object.fromEntries(
      myReviews.map((review) => [
        review.year,
        { published: review.published, hidden: review.hidden },
      ]),
    ) as Record<number, { published: boolean; hidden: boolean }>,
    review: year
      ? (myReviews.find((review) => review.year === year) ?? null)
      : null,
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!context.currentUser) return redirect('/login')
  const access = await getBepisAccess(context.prisma, context.currentUser)
  if (!access.canWrite) throw data('Sem permissão', { status: 403 })

  const formData = await request.formData()
  const year = Number(formData.get('year'))
  if (!bepisWritableYears().includes(year)) {
    throw data('Ano inválido', { status: 400 })
  }
  const intent = String(formData.get('intent'))
  let criticId = context.currentUser.id
  // Admin+ escrevendo pela conta de outro crítico.
  const asId = Number(formData.get('como'))
  if (asId && asId !== criticId) {
    if (!context.currentUser.isOwner) {
      throw data('Sem permissão', { status: 403 })
    }
    const other = await context.prisma.user.findUnique({
      where: { id: asId },
      select: { isCritic: true },
    })
    if (!other?.isCritic) throw data('Crítico não encontrado', { status: 400 })
    criticId = asId
  }

  const picks = BEPIS_CATEGORIES.map((category, index) => ({
    category,
    igdbId: Number(formData.get(`igdb-${index}`)) || null,
    coverImageId:
      String(formData.get(`cover-${index}`) ?? '')
        .replace(/[^a-z0-9]/gi, '')
        .slice(0, 40) || null,
    gameName: String(formData.get(`game-${index}`) ?? '')
      .trim()
      .slice(0, MAX_GAME),
    comment: String(formData.get(`comment-${index}`) ?? '')
      .trim()
      .slice(0, MAX_TEXT),
    honorableMentions: String(formData.get(`mentions-${index}`) ?? '')
      .trim()
      .slice(0, MAX_TEXT),
  }))
  const filled = picks.filter((pick) => pick.gameName)

  if (intent === 'publish' && filled.length === 0) {
    return {
      error: 'Preencha o jogo de pelo menos uma categoria para publicar.',
    }
  }

  await context.prisma.$transaction(async (tx) => {
    const review = await tx.bepisReview.upsert({
      where: { year_criticId: { year, criticId } },
      create: { year, criticId, published: intent === 'publish' },
      // Rascunho não muda o status; publicar/despublicar muda.
      update:
        intent === 'publish'
          ? { published: true }
          : intent === 'unpublish'
            ? { published: false }
            : {},
    })
    await tx.bepisPick.deleteMany({ where: { reviewId: review.id } })
    if (filled.length > 0) {
      await tx.bepisPick.createMany({
        data: filled.map((pick) => ({
          reviewId: review.id,
          category: pick.category,
          gameName: pick.gameName,
          comment: pick.comment || null,
          honorableMentions: pick.honorableMentions || null,
          igdbId: pick.igdbId,
          coverImageId: pick.coverImageId,
        })),
      })
    }
  })

  const messages: Record<string, string> = {
    publish: 'Crítica publicada!',
    unpublish: 'Crítica despublicada. Agora ela é só um rascunho.',
    draft: 'Rascunho salvo.',
  }
  return { success: messages[intent] ?? 'Salvo.' }
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { years, year, statusByYear, review, critics, selfId, actingAs } =
    loaderData
  const asQuery = actingAs ? `&como=${actingAs.id}` : ''
  const navigation = useNavigation()
  const saving = navigation.state === 'submitting'
  const status = year ? statusByYear[year] : undefined
  const pickFor = (category: string) =>
    review?.picks.find((pick) => pick.category === category)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/bepis" />
      <header className="mb-8 text-center">
        <p className={UI_EYEBROW}>Prêmio B.E.P.I.S.</p>
        <h1 className="mt-1 text-4xl font-black tracking-tight uppercase sm:text-5xl">
          {actingAs ? `Críticas de @${actingAs.nickname}` : 'Minhas críticas'}
        </h1>
        <p className="text-foreground/70 mt-2 text-sm">
          Escolha o ano e preencha as categorias. Só aparece no site o que você
          publicar.
        </p>
      </header>

      {/* Admin+: escolher por qual crítico escrever */}
      {critics.length > 1 && (
        <nav
          aria-label="Escrever como"
          className="border-award/40 mb-8 rounded-2xl border-2 border-dashed p-4"
        >
          <p className="text-award mb-3 text-center text-xs font-bold tracking-[0.2em] uppercase">
            ★ Escrevendo como
          </p>
          <ul className="flex flex-wrap justify-center gap-2">
            {critics.map((critic) => {
              const active = (actingAs?.id ?? selfId) === critic.id
              const query = new URLSearchParams()
              if (year) query.set('ano', String(year))
              if (critic.id !== selfId) query.set('como', String(critic.id))
              const qs = query.toString()
              return (
                <li key={critic.id}>
                  <Link
                    to={qs ? `?${qs}` : '?'}
                    preventScrollReset
                    aria-current={active ? 'page' : undefined}
                    className={`block rounded-full border-2 px-3.5 py-1 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-award bg-award text-background'
                        : 'border-foreground/20 hover:border-award'
                    }`}
                  >
                    {critic.id === selfId ? 'Eu' : `@${critic.nickname}`}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

      {/* Anos, agrupados por década */}
      <nav aria-label="Escolha o ano" className="mb-10 space-y-5">
        {groupByDecade(years, (item) => item).map((group) => (
          <div key={group.decade}>
            <p className={`${UI_EYEBROW} mb-2 text-center`}>
              Anos {group.decade}
            </p>
            <ul className="flex flex-wrap justify-center gap-2">
              {group.items.map((item) => {
                const active = item === year
                const itemStatus = statusByYear[item]
                const label = !itemStatus
                  ? 'Não iniciada'
                  : itemStatus.hidden
                    ? 'Oculta pelo admin'
                    : itemStatus.published
                      ? 'Publicada'
                      : 'Rascunho'
                const dot = !itemStatus
                  ? null
                  : itemStatus.hidden
                    ? 'bg-warning'
                    : itemStatus.published
                      ? 'bg-foreground'
                      : 'border-foreground bg-background border-2'
                return (
                  <li key={item}>
                    <Link
                      to={`?ano=${item}${asQuery}`}
                      preventScrollReset
                      aria-current={active ? 'page' : undefined}
                      title={`${item}: ${label}`}
                      aria-label={`${item}, ${label}`}
                      className={`relative flex w-[3.75rem] items-center justify-center rounded-xl border-2 py-1.5 text-base font-black tracking-tight transition-all hover:-translate-y-0.5 sm:w-16 sm:text-lg ${
                        active
                          ? 'border-accent bg-accent text-on-accent shadow-lg'
                          : 'border-foreground/20 bg-surface hover:border-accent'
                      }`}
                    >
                      {item}
                      {dot && (
                        <span
                          aria-hidden
                          className={`ring-background absolute -top-1 -right-1 h-3 w-3 rounded-full ring-2 ${dot}`}
                        />
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
        <p className="text-foreground/60 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="bg-foreground h-2.5 w-2.5 rounded-full" />{' '}
            Publicada
          </span>
          <span className="flex items-center gap-1.5">
            <span className="border-foreground h-2.5 w-2.5 rounded-full border-2" />{' '}
            Rascunho
          </span>
          <span className="flex items-center gap-1.5">
            <span className="bg-warning h-2.5 w-2.5 rounded-full" /> Oculta pelo
            admin
          </span>
        </p>
      </nav>

      {!year ? (
        <p className="text-foreground/60 text-center">
          Escolha um ano para começar.
        </p>
      ) : (
        <Form method="post" key={year} className="home-slide-in space-y-5">
          <input type="hidden" name="year" value={year} />
          {actingAs && <input type="hidden" name="como" value={actingAs.id} />}

          <h2 className="text-center text-3xl font-black tracking-tight">
            {year}
            <span className="text-foreground/60 ml-3 align-middle text-xs font-bold tracking-wider uppercase">
              {!status
                ? 'Não iniciada'
                : status.hidden
                  ? 'Oculta pelo admin'
                  : status.published
                    ? 'Publicada'
                    : 'Rascunho'}
            </span>
          </h2>

          {status?.hidden && (
            <p className="bg-warning text-on-warning rounded-2xl px-4 py-3 text-sm font-semibold">
              Um admin ocultou sua crítica de {year}. Ela não aparece no site
              até ser liberada.
            </p>
          )}

          {BEPIS_CATEGORIES.map((category, index) => {
            const pick = pickFor(category)
            const isFeatured = index === 0
            return (
              <fieldset
                key={category}
                className={`${UI_CARD} p-5 ${isFeatured ? 'ring-accent ring-2' : ''}`}
              >
                <legend className="sr-only">{category}</legend>
                <p className="mb-3 text-lg font-black tracking-tight">
                  {index + 1}. {category}
                </p>
                <div className="space-y-3">
                  <GameSearchField
                    index={index}
                    defaultName={pick?.gameName ?? ''}
                    defaultIgdbId={pick?.igdbId ?? null}
                    defaultCoverImageId={pick?.coverImageId ?? null}
                    maxLength={MAX_GAME}
                    year={year}
                  />
                  <div>
                    <label
                      htmlFor={`comment-${index}`}
                      className="mb-1 block text-sm font-medium"
                    >
                      Comentário
                    </label>
                    <textarea
                      id={`comment-${index}`}
                      name={`comment-${index}`}
                      defaultValue={pick?.comment ?? ''}
                      maxLength={MAX_TEXT}
                      rows={3}
                      placeholder="Por que esse jogo merece o prêmio?"
                      className={UI_INPUT}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`mentions-${index}`}
                      className="mb-1 block text-sm font-medium"
                    >
                      Menções honrosas{' '}
                      <span className="text-foreground/50 font-normal">
                        (uma por linha)
                      </span>
                    </label>
                    <textarea
                      id={`mentions-${index}`}
                      name={`mentions-${index}`}
                      defaultValue={pick?.honorableMentions ?? ''}
                      maxLength={MAX_TEXT}
                      rows={2}
                      className={UI_INPUT}
                    />
                  </div>
                </div>
              </fieldset>
            )
          })}

          {/* Ações (fixas no rodapé da tela) */}
          <div className="bg-background/95 border-foreground/15 sticky bottom-0 z-10 -mx-4 flex flex-col gap-3 border-t px-4 py-4 backdrop-blur sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:rounded-2xl sm:border">
            <p className="text-sm font-semibold" aria-live="polite">
              {actionData && 'error' in actionData && (
                <span className="text-error">{actionData.error}</span>
              )}
              {actionData && 'success' in actionData && (
                <span className="text-success">{actionData.success}</span>
              )}
              {!actionData && (
                <span className="text-foreground/60">
                  {status?.published
                    ? 'Publicada'
                    : status
                      ? 'Rascunho'
                      : 'Ainda não salva'}
                </span>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              {status?.published ? (
                <button
                  type="submit"
                  name="intent"
                  value="unpublish"
                  disabled={saving}
                  className={UI_BUTTON_GHOST}
                >
                  Despublicar
                </button>
              ) : (
                <button
                  type="submit"
                  name="intent"
                  value="draft"
                  disabled={saving}
                  className={UI_BUTTON_GHOST}
                >
                  Salvar rascunho
                </button>
              )}
              <button
                type="submit"
                name="intent"
                value="publish"
                disabled={saving}
                className={UI_BUTTON_PRIMARY}
              >
                {saving
                  ? 'Salvando…'
                  : status?.published
                    ? 'Salvar e manter publicada'
                    : 'Publicar'}
              </button>
            </div>
          </div>
        </Form>
      )}
    </div>
  )
}
