import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import { UI_INPUT } from '~/components/ui/ui-styles'
import { igdbCoverUrl } from '~/lib/bepis'

type Game = {
  id: number
  name: string
  year: number | null
  coverImageId: string | null
}

type SearchResult = {
  configured: boolean
  games: Game[]
  error?: boolean
}

const SEARCH_DELAY_MS = 350

/**
 * Campo "Nome do jogo" com busca no IGDB: ao escolher um resultado,
 * guarda o id do jogo e a capa em campos escondidos.
 * Digitar à mão continua funcionando (sem capa).
 */
export default function GameSearchField({
  index,
  defaultName,
  defaultIgdbId,
  defaultCoverImageId,
  maxLength,
  year,
  onSelect,
}: {
  index: number
  defaultName: string
  defaultIgdbId: number | null
  defaultCoverImageId: string | null
  maxLength: number
  /** Ano da crítica: jogos lançados nele aparecem primeiro na busca. */
  year?: number | null
  /** Avisado quando um jogo é escolhido na lista de resultados. */
  onSelect?: (game: Game) => void
}) {
  const fetcher = useFetcher<SearchResult>()
  const [name, setName] = useState(defaultName)
  const [igdbId, setIgdbId] = useState<number | null>(defaultIgdbId)
  const [coverImageId, setCoverImageId] = useState<string | null>(
    defaultCoverImageId,
  )
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Fecha a lista ao clicar fora.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onType = (value: string) => {
    setName(value)
    // Nome mudou à mão: a capa escolhida antes deixa de valer.
    setIgdbId(null)
    setCoverImageId(null)
    window.clearTimeout(timer.current)
    if (value.trim().length < 2) {
      setOpen(false)
      return
    }
    timer.current = window.setTimeout(() => {
      void fetcher.load(
        `/bepis/buscar-jogo?q=${encodeURIComponent(value.trim())}${year ? `&ano=${year}` : ''}`,
      )
      setOpen(true)
    }, SEARCH_DELAY_MS)
  }

  const choose = (game: Game) => {
    setName(game.name)
    setIgdbId(game.id)
    setCoverImageId(game.coverImageId)
    setOpen(false)
    onSelect?.(game)
  }

  const results = fetcher.data?.games ?? []
  const loading = fetcher.state === 'loading'
  const notConfigured = fetcher.data && !fetcher.data.configured

  return (
    <div ref={wrapperRef} className="relative">
      <label
        htmlFor={`game-${index}`}
        className="mb-1 block text-sm font-medium"
      >
        Nome do jogo
      </label>
      <div className="flex items-start gap-3">
        {coverImageId && (
          <div className="relative shrink-0">
            <img
              src={igdbCoverUrl(coverImageId, 'cover_small')}
              alt=""
              width={45}
              height={64}
              className="h-16 w-[2.8rem] rounded-md object-cover shadow"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <input
            id={`game-${index}`}
            name={`game-${index}`}
            value={name}
            onChange={(event) => onType(event.target.value)}
            onFocus={() => results.length > 0 && setOpen(true)}
            onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
            maxLength={maxLength}
            autoComplete="off"
            placeholder="Digite para buscar. Ex.: Hades II ou Keeper 2025"
            role="combobox"
            aria-expanded={open}
            aria-controls={`game-results-${index}`}
            className={UI_INPUT}
          />
          {coverImageId && (
            <button
              type="button"
              onClick={() => {
                setIgdbId(null)
                setCoverImageId(null)
              }}
              className="text-foreground/60 hover:text-foreground mt-1 text-xs underline underline-offset-4"
            >
              Remover capa
            </button>
          )}
        </div>
      </div>
      <input type="hidden" name={`igdb-${index}`} value={igdbId ?? ''} />
      <input type="hidden" name={`cover-${index}`} value={coverImageId ?? ''} />

      {open && (
        <ul
          id={`game-results-${index}`}
          role="listbox"
          className="border-foreground/20 bg-background absolute right-0 left-0 z-20 mt-1 max-h-80 overflow-y-auto rounded-2xl border p-1 shadow-2xl"
        >
          {loading && results.length === 0 && (
            <li className="text-foreground/60 px-3 py-2 text-sm">Buscando…</li>
          )}
          {notConfigured && (
            <li className="text-foreground/60 px-3 py-2 text-sm">
              Busca de capas desligada (faltam as chaves do IGDB). Pode digitar
              o nome normalmente.
            </li>
          )}
          {fetcher.data?.error && (
            <li className="text-error px-3 py-2 text-sm">
              Não foi possível buscar agora. Tente de novo em instantes.
            </li>
          )}
          {!loading &&
            fetcher.data?.configured &&
            results.length === 0 &&
            !fetcher.data.error && (
              <li className="text-foreground/60 px-3 py-2 text-sm">
                Nenhum jogo encontrado. Tente o nome em inglês ou com o ano
                (ex.: Keeper 2025).
              </li>
            )}
          {results.map((game) => (
            <li key={game.id} role="option" aria-selected={game.id === igdbId}>
              <button
                type="button"
                onClick={() => choose(game)}
                className="hover:bg-foreground/10 flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left"
              >
                {game.coverImageId ? (
                  <img
                    src={igdbCoverUrl(game.coverImageId, 'cover_small')}
                    alt=""
                    loading="lazy"
                    className="h-12 w-9 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span className="bg-foreground/10 h-12 w-9 shrink-0 rounded" />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">
                    {game.name}
                  </span>
                  {game.year && (
                    <span className="text-foreground/60 block text-xs">
                      {game.year}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
