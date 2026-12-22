import type { PrismaClient } from '~/generated/prisma/client'
import {
  sameGame,
  SUGGESTION_LIMIT,
  type Suggestion,
} from '~/lib/bepis-suggestions'
import { topIgdbGamesOfYear } from '~/lib/igdb.server'

export { sameGame, SUGGESTION_LIMIT, type Suggestion }

/*
 * Sugestões da votação da comunidade (Jogo do Ano), por ano.
 * Se o Admin+ editou a lista do ano, vale a dele; senão é automática:
 * Jogos do Ano dos críticos do Mazeps + os mais aclamados do ano no IGDB.
 */

async function criticPicksOfYear(prisma: PrismaClient, year: number) {
  return prisma.bepisPick
    .findMany({
      where: {
        category: 'Jogo do Ano',
        gameName: { not: '' },
        review: { year, published: true, hidden: false },
      },
      select: { gameName: true, igdbId: true, coverImageId: true },
    })
    .catch(() => [])
}

/** Lista automática (críticos primeiro, depois IGDB). */
export async function automaticSuggestions(
  prisma: PrismaClient,
  year: number,
): Promise<Suggestion[]> {
  const list: Suggestion[] = []
  const add = (item: Suggestion) => {
    if (list.length >= SUGGESTION_LIMIT) return
    if (list.some((existing) => sameGame(existing, item))) return
    list.push(item)
  }
  for (const pick of await criticPicksOfYear(prisma, year)) {
    add({ ...pick, fromCritics: true })
  }
  try {
    for (const game of await topIgdbGamesOfYear(year, SUGGESTION_LIMIT)) {
      add({
        gameName: game.name,
        igdbId: game.id,
        coverImageId: game.coverImageId,
        fromCritics: false,
      })
    }
  } catch (error) {
    console.error('[votação] falha ao buscar sugestões no IGDB', error)
  }
  return list
}

/** Sugestões que valem para o ano (a lista do Admin+ ou a automática). */
export async function loadVoteSuggestions(
  prisma: PrismaClient,
  year: number,
): Promise<{ items: Suggestion[]; custom: boolean }> {
  const saved = await prisma.bepisVoteSuggestion
    .findMany({
      where: { year },
      orderBy: { position: 'asc' },
      select: { gameName: true, igdbId: true, coverImageId: true },
    })
    .catch(() => [])
  if (saved.length === 0) {
    return { items: await automaticSuggestions(prisma, year), custom: false }
  }
  const picks = await criticPicksOfYear(prisma, year)
  return {
    items: saved.map((item) => ({
      ...item,
      fromCritics: picks.some((pick) => sameGame(pick, item)),
    })),
    custom: true,
  }
}
