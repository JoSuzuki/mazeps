import { useEffect, useState } from 'react'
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
import { bepisWritableYears, igdbCoverUrl } from '~/lib/bepis'
import { sameGame, SUGGESTION_LIMIT } from '~/lib/bepis-suggestions'
import { loadVoteSuggestions } from '~/lib/bepis-suggestions.server'

type Item = {
  gameName: string
  igdbId: number | null
  coverImageId: string | null
}

export function meta() {
  return [{ title: 'Editar sugestões da votação | Mazeps' }]
}

/** Só o Admin+ edita as sugestões da votação da comunidade. */
export async function loader({ request, context }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')
  if (!context.currentUser.isOwner) return redirect('/bepis/votar')

  const years = bepisWritableYears()
  const yearParam = Number(new URL(request.url).searchParams.get('ano'))
  if (!years.includes(yearParam)) return redirect('/bepis/votar')

  const { items, custom } = await loadVoteSuggestions(context.prisma, yearParam)
  return {
    year: yearParam,
    custom,
    items: items.map(({ gameName, igdbId, coverImageId }) => ({
      gameName,
      igdbId,
      coverImageId,
    })),
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!context.currentUser?.isOwner) {
    throw data('Sem permissão', { status: 403 })
  }
  const formData = await request.formData()
  const year = Number(formData.get('year'))
  if (!bepisWritableYears().includes(year)) {
    throw data('Ano inválido', { status: 400 })
  }

  if (formData.get('intent') === 'reset') {
    await context.prisma.bepisVoteSuggestion.deleteMany({ where: { year } })
    return { message: 'Voltou para a lista automática.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(String(formData.get('items') ?? '[]'))
  } catch {
    throw data('Lista inválida', { status: 400 })
  }
  const items: Item[] = []
  for (const raw of Array.isArray(parsed) ? parsed : []) {
    const gameName = String(raw?.gameName ?? '')
      .trim()
      .slice(0, 120)
    if (!gameName) continue
    const item = {
      gameName,
      igdbId: Number(raw?.igdbId) || null,
      coverImageId:
        String(raw?.coverImageId ?? '')
          .replace(/[^a-z0-9]/gi, '')
          .slice(0, 40) || null,
    }
    if (items.some((existing) => sameGame(existing, item))) continue
    items.push(item)
    if (items.length >= SUGGESTION_LIMIT) break
  }
  if (items.length === 0) {
    return { error: 'A lista precisa de pelo menos um jogo.' }
  }

  await context.prisma.$transaction([
    context.prisma.bepisVoteSuggestion.deleteMany({ where: { year } }),
    context.prisma.bepisVoteSuggestion.createMany({
      data: items.map((item, position) => ({ year, position, ...item })),
    }),
  ])
  return { message: 'Lista salva! Ela já aparece na votação.' }
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { year, custom } = loaderData
  const navigation = useNavigation()
  const saving = navigation.state === 'submitting'
  const [items, setItems] = useState<Item[]>(loaderData.items)
  const [searchKey, setSearchKey] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  // Depois de salvar ou voltar ao automático, mostra a lista que ficou valendo.
  useEffect(() => setItems(loaderData.items), [loaderData.items])

  const move = (index: number, delta: number) => {
    setItems((list) => {
      const next = [...list]
      const target = index + delta
      if (target < 0 || target >= next.length) return list
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const add = (game: {
    id: number
    name: string
    coverImageId: string | null
  }) => {
    const item = {
      gameName: game.name,
      igdbId: game.id,
      coverImageId: game.coverImageId,
    }
    setSearchKey((key) => key + 1)
    if (items.some((existing) => existing.igdbId === item.igdbId)) {
      setNotice(`${item.gameName} já está na lista.`)
      return
    }
    if (items.length >= SUGGESTION_LIMIT) {
      setNotice(
        `A lista tem no máximo ${SUGGESTION_LIMIT} jogos. Tire um antes.`,
      )
      return
    }
    setNotice(null)
    setItems([...items, item])
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <BackButtonPortal to={`/bepis/votar?ano=${year}`} />
      <header className="mb-6 text-center">
        <p className="text-award text-xs font-bold tracking-[0.2em] uppercase">
          ★ Só o Admin+ vê
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight uppercase sm:text-4xl">
          Sugestões de {year}
        </h1>
        <p className="text-foreground/65 mt-2 text-sm">
          {custom
            ? 'Esta é a sua lista para este ano.'
            : 'Por enquanto a lista é automática (críticos + mais aclamados no IGDB). Ao salvar, ela passa a ser a sua.'}
        </p>
      </header>

      <div className={`${UI_CARD} space-y-4 p-5 sm:p-6`}>
        <ol className="space-y-2">
          {items.map((item, index) => (
            <li
              key={`${item.igdbId ?? item.gameName}`}
              className="bg-background/60 border-foreground/10 flex items-center gap-3 rounded-xl border p-2"
            >
              <span className="text-foreground/50 w-6 text-center font-black">
                {index + 1}
              </span>
              {item.coverImageId ? (
                <img
                  src={igdbCoverUrl(item.coverImageId, 'cover_small')}
                  alt=""
                  className="h-12 w-9 shrink-0 rounded object-cover"
                />
              ) : (
                <span className="bg-foreground/10 flex h-12 w-9 shrink-0 items-center justify-center rounded">
                  <TrophyIcon className="text-foreground/50 h-4 w-4" />
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                {item.gameName}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label={`Subir ${item.gameName}`}
                  className="hover:bg-foreground/10 h-8 w-8 rounded-full disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  aria-label={`Descer ${item.gameName}`}
                  className="hover:bg-foreground/10 h-8 w-8 rounded-full disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setItems((list) => list.filter((_, i) => i !== index))
                  }
                  aria-label={`Tirar ${item.gameName}`}
                  className="text-error hover:bg-error/10 h-8 w-8 rounded-full text-lg"
                >
                  ×
                </button>
              </span>
            </li>
          ))}
        </ol>
        {items.length === 0 && (
          <p className="text-foreground/60 text-center text-sm">
            A lista está vazia. Adicione jogos abaixo.
          </p>
        )}

        <div className="border-foreground/10 border-t pt-4">
          <p className="mb-2 text-sm font-semibold">
            Adicionar jogo ({items.length}/{SUGGESTION_LIMIT})
          </p>
          <GameSearchField
            key={searchKey}
            index={99}
            defaultName=""
            defaultIgdbId={null}
            defaultCoverImageId={null}
            maxLength={120}
            year={year}
            onSelect={add}
          />
          {notice && <p className="text-warning mt-2 text-sm">{notice}</p>}
        </div>

        {actionData && 'error' in actionData && actionData.error && (
          <p className="text-error text-sm font-medium">{actionData.error}</p>
        )}
        {actionData && 'message' in actionData && actionData.message && (
          <p className="text-sm font-medium">✓ {actionData.message}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Form method="post">
            <input type="hidden" name="year" value={year} />
            <input type="hidden" name="intent" value="reset" />
            <button
              type="submit"
              className={UI_BUTTON_GHOST}
              disabled={saving || !custom}
              title={custom ? undefined : 'A lista já é automática'}
            >
              Voltar ao automático
            </button>
          </Form>
          <div className="flex gap-2">
            <Link to={`/bepis/votar?ano=${year}`} className={UI_BUTTON_GHOST}>
              Cancelar
            </Link>
            <Form method="post">
              <input type="hidden" name="year" value={year} />
              <input type="hidden" name="intent" value="save" />
              <input type="hidden" name="items" value={JSON.stringify(items)} />
              <button
                type="submit"
                className={UI_BUTTON_PRIMARY}
                disabled={saving || items.length === 0}
              >
                {saving ? 'Salvando…' : 'Salvar lista'}
              </button>
            </Form>
          </div>
        </div>
      </div>
      <p className={`${UI_EYEBROW} mt-4 text-center`}>
        Mudanças só valem depois de salvar
      </p>
    </div>
  )
}
