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

export async function searchIgdbGames(
  query: string,
  limit = 6,
): Promise<IgdbGame[]> {
  const term = query.trim().slice(0, 80)
  if (!term || !isIgdbConfigured()) return []

  const token = await getAccessToken()
  const response = await fetch(GAMES_URL, {
    method: 'POST',
    headers: {
      'Client-ID': process.env.TWITCH_CLIENT_ID ?? '',
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
    body: `search "${escapeQuery(term)}"; fields name, first_release_date, cover.image_id; limit ${limit};`,
  })
  if (response.status === 401) {
    cachedToken = null // token vencido/revogado: tenta de novo na próxima busca
  }
  if (!response.ok) throw new Error(`IGDB: HTTP ${response.status}`)

  const games = (await response.json()) as Array<{
    id: number
    name: string
    first_release_date?: number
    cover?: { image_id?: string }
  }>
  return games.map((game) => ({
    id: game.id,
    name: game.name,
    year: game.first_release_date
      ? new Date(game.first_release_date * 1000).getUTCFullYear()
      : null,
    coverImageId: game.cover?.image_id ?? null,
  }))
}
