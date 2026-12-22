/**
 * Busca de jogos no IGDB (api-docs.igdb.com), usada no formulário do Prêmio BEPIS.
 *
 * Precisa das variáveis de ambiente TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET
 * (aplicativo registrado no Twitch Developer Console, tipo "Confidential").
 * Sem elas, a busca fica desligada e o formulário continua funcionando só com o nome.
 */

const TOKEN_URL = 'https://id.twitch.tv/oauth2/token'
const GAMES_URL = 'https://api.igdb.com/v4/games'

export type IgdbGame = {
  id: number
  name: string
  year: number | null
  coverImageId: string | null
}

let cachedToken: { value: string; expiresAt: number } | null = null

export function isIgdbConfigured() {
  return Boolean(
    process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET,
  )
}

async function getAccessToken(): Promise<string> {
  // Reaproveita o token até 1 minuto antes de expirar.
  if (cachedToken && cachedToken.expiresAt - 60_000 > Date.now()) {
    return cachedToken.value
  }
  const url = new URL(TOKEN_URL)
  url.searchParams.set('client_id', process.env.TWITCH_CLIENT_ID ?? '')
  url.searchParams.set('client_secret', process.env.TWITCH_CLIENT_SECRET ?? '')
  url.searchParams.set('grant_type', 'client_credentials')
  const response = await fetch(url, { method: 'POST' })
  if (!response.ok) throw new Error(`Twitch token: HTTP ${response.status}`)
  const body = (await response.json()) as {
    access_token: string
    expires_in: number
  }
  cachedToken = {
    value: body.access_token,
    expiresAt: Date.now() + body.expires_in * 1000,
  }
  return cachedToken.value
}

/** Escapa aspas e barras para a consulta Apicalypse. */
function escapeQuery(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

type IgdbRawGame = {
  id: number
  name: string
  first_release_date?: number
  cover?: { image_id?: string }
}

async function queryIgdb(body: string): Promise<IgdbRawGame[]> {
  const token = await getAccessToken()
  const response = await fetch(GAMES_URL, {
    method: 'POST',
    headers: {
      'Client-ID': process.env.TWITCH_CLIENT_ID ?? '',
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body,
  })
  if (response.status === 401) {
    cachedToken = null // token vencido/revogado: tenta de novo na próxima busca
  }
  if (!response.ok) throw new Error(`IGDB: HTTP ${response.status}`)
  return (await response.json()) as IgdbRawGame[]
}

function toUnix(year: number) {
  return Math.floor(Date.UTC(year, 0, 1) / 1000)
}

function releaseYear(game: IgdbRawGame) {
  return game.first_release_date
    ? new Date(game.first_release_date * 1000).getUTCFullYear()
    : null
}

/**
 * "Keeper 2025" → { term: "Keeper", year: 2025 }.
 * Só vale para anos possíveis de lançamento: "Cyberpunk 2077" fica como está.
 */
export function splitYearFromQuery(query: string) {
  const trimmed = query.trim()
  const match = trimmed.match(/^(.*\S)\s+\(?((?:19|20)\d{2})\)?$/)
  const year = match ? Number(match[2]) : null
  const maxYear = new Date().getUTCFullYear() + 1
  if (!match || !year || year < 1970 || year > maxYear) {
    return { term: trimmed, year: null }
  }
  return { term: match[1], year }
}

const FIELDS = 'fields name, first_release_date, cover.image_id;'
/** Sem edições/versões (GOTY, Deluxe...): só o jogo original. */
const ONLY_ORIGINALS = 'version_parent = null'

/**
 * Busca jogos no IGDB.
 * - Um ano no fim da busca ("Keeper 2025") põe primeiro os jogos daquele ano.
 * - Sem ano na busca, `preferYear` (o ano da crítica) põe primeiro os jogos
 *   lançados nele ou no ano anterior.
 * - Em ambos os casos os outros resultados continuam aparecendo depois.
 */
export async function searchIgdbGames(
  query: string,
  {
    preferYear = null,
    limit = 8,
  }: { preferYear?: number | null; limit?: number } = {},
): Promise<IgdbGame[]> {
  const trimmed = query.trim().slice(0, 80)
  if (!trimmed || !isIgdbConfigured()) return []
  const { term, year: typedYear } = splitYearFromQuery(trimmed)
  const searchFor = (text: string) => `search "${escapeQuery(text)}";`
  const releasedBetween = (from: number, to: number) =>
    `first_release_date >= ${toUnix(from)} & first_release_date < ${toUnix(to)}`

  // Ano digitado na busca vale mais que o ano da crítica.
  const year = typedYear ?? preferYear
  if (!year) {
    return toGames(
      await queryIgdb(
        `${searchFor(trimmed)} ${FIELDS} where ${ONLY_ORIGINALS}; limit ${limit};`,
      ),
      limit,
    )
  }

  // Duas buscas em paralelo: perto do ano + geral (com o texto inteiro,
  // para nomes que têm ano, como "FIFA 2010").
  const [from, to] = typedYear ? [year, year + 1] : [year - 1, year + 1]
  const [nearYear, general] = await Promise.all([
    queryIgdb(
      `${searchFor(term)} ${FIELDS} where ${ONLY_ORIGINALS} & ${releasedBetween(from, to)}; limit ${limit};`,
    ),
    queryIgdb(
      `${searchFor(trimmed)} ${FIELDS} where ${ONLY_ORIGINALS}; limit ${limit * 2};`,
    ),
  ])
  const distance = (game: IgdbRawGame) => {
    const released = releaseYear(game)
    return released === null ? 99 : Math.abs(released - year)
  }
  // Mesmo ano primeiro, depois o vizinho; o resto vem na ordem do IGDB.
  const near = [...nearYear].sort((a, b) => distance(a) - distance(b))
  const seen = new Set(near.map((game) => game.id))
  return toGames(
    [...near, ...general.filter((game) => !seen.has(game.id))],
    limit,
  )
}

function toGames(games: IgdbRawGame[], limit: number): IgdbGame[] {
  return games.slice(0, limit).map((game) => ({
    id: game.id,
    name: game.name,
    year: releaseYear(game),
    coverImageId: game.cover?.image_id ?? null,
  }))
}

const topOfYearCache = new Map<number, { at: number; games: IgdbGame[] }>()
const TOP_CACHE_MS = 12 * 60 * 60 * 1000

/**
 * Jogos mais aclamados de um ano no IGDB (mais avaliados pela crítica e pelo
 * público), sem DLCs, expansões nem edições. Guardado em cache por 12 horas.
 */
export async function topIgdbGamesOfYear(
  year: number,
  limit = 10,
): Promise<IgdbGame[]> {
  if (!isIgdbConfigured()) return []
  const cached = topOfYearCache.get(year)
  if (cached && Date.now() - cached.at < TOP_CACHE_MS) {
    return cached.games.slice(0, limit)
  }
  const from = toUnix(year)
  const to = toUnix(year + 1)
  const games = toGames(
    await queryIgdb(
      `${FIELDS} where ${ONLY_ORIGINALS} & parent_game = null & first_release_date >= ${from} & first_release_date < ${to} & total_rating_count > 0; sort total_rating_count desc; limit 20;`,
    ),
    20,
  )
  topOfYearCache.set(year, { at: Date.now(), games })
  return games.slice(0, limit)
}
