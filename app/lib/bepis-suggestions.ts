/** Partes das sugestões da votação usadas também na tela (sem banco). */

export const SUGGESTION_LIMIT = 10

export type Suggestion = {
  gameName: string
  igdbId: number | null
  coverImageId: string | null
  /** Escolhido como Jogo do Ano por algum crítico do Mazeps. */
  fromCritics: boolean
}

function normalize(name: string) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function sameGame(
  a: { igdbId: number | null; gameName: string },
  b: { igdbId: number | null; gameName: string },
) {
  if (a.igdbId && b.igdbId) return a.igdbId === b.igdbId
  return normalize(a.gameName) === normalize(b.gameName)
}
