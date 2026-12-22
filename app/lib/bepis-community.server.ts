import type { PrismaClient } from '~/generated/prisma/client'
import { igdbCoverUrl } from '~/lib/bepis'

/*
 * Votação da comunidade para o Jogo do Ano do Prêmio B.E.P.I.S.
 * Qualquer conta logada vota uma única vez por ano, menos os críticos
 * (eles já têm a premiação deles). Votos de quem virou crítico não contam.
 */

export type CommunityGame = {
  gameName: string
  votes: number
  coverUrl: string | null
}

export type CommunityYear = {
  year: number
  total: number
  games: CommunityGame[]
}

/** Mesmo jogo = mesmo id do IGDB; sem id, o nome sem maiúsculas/acentos. */
function gameKey(vote: { igdbId: number | null; gameName: string }) {
  if (vote.igdbId) return `igdb:${vote.igdbId}`
  return `nome:${vote.gameName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()}`
}

/** Resultado por ano (jogos do mais votado para o menos votado). */
export async function loadCommunityResults(
  prisma: PrismaClient,
): Promise<CommunityYear[]> {
  const votes = await prisma.bepisCommunityVote.findMany({
    where: { user: { isCritic: false } },
    select: { year: true, gameName: true, igdbId: true, coverImageId: true },
  })

  const years = new Map<
    number,
    Map<
      string,
      { names: Map<string, number>; votes: number; cover: string | null }
    >
  >()
  for (const vote of votes) {
    const byGame = years.get(vote.year) ?? new Map()
    const key = gameKey(vote)
    const entry = byGame.get(key) ?? { names: new Map(), votes: 0, cover: null }
    entry.votes += 1
    entry.names.set(vote.gameName, (entry.names.get(vote.gameName) ?? 0) + 1)
    entry.cover = entry.cover ?? vote.coverImageId
    byGame.set(key, entry)
    years.set(vote.year, byGame)
  }

  return [...years.entries()]
    .map(([year, byGame]) => {
      const games = [...byGame.values()]
        .map((entry) => ({
          // o nome escrito pela maioria
          gameName: [...entry.names.entries()].sort(
            (a, b) => b[1] - a[1],
          )[0][0],
          votes: entry.votes,
          coverUrl: entry.cover ? igdbCoverUrl(entry.cover) : null,
        }))
        .sort(
          (a, b) =>
            b.votes - a.votes || a.gameName.localeCompare(b.gameName, 'pt-BR'),
        )
      return {
        year,
        total: games.reduce((sum, game) => sum + game.votes, 0),
        games,
      }
    })
    .sort((a, b) => b.year - a.year)
}
