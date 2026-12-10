/**
 * Prêmio BEPIS — premiação anual de videogames dos críticos do Mazeps.
 * Configuração compartilhada entre a página pública e a página de edição.
 */

/** Categorias, na ordem em que aparecem. A primeira é o destaque (Jogo do Ano). */
export const BEPIS_CATEGORIES = [
  'Jogo do Ano',
  'Música',
  'Estética',
  'Enredo',
  'Elenco',
  'RPG',
  'Ação/Aventura',
  'Jogabilidade',
  'Multijogador',
  'Atmosfera',
  'Enigma',
  'Revelação',
  'Decepção',
  'Reconhecimento',
] as const

export type BepisCategory = (typeof BEPIS_CATEGORIES)[number]

/** Primeiro ano em que críticas podem ser escritas. */
export const BEPIS_FIRST_YEAR = 2010

/** Anos disponíveis para escrever, do mais recente para o mais antigo. */
export function bepisWritableYears(now = new Date()): number[] {
  const current = Number(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
    }).format(now),
  )
  const years: number[] = []
  for (let year = current; year >= BEPIS_FIRST_YEAR; year--) years.push(year)
  return years
}

/** Agrupa anos por década (mais recente primeiro), mantendo a ordem recebida. */
export function groupByDecade<T>(
  items: T[],
  yearOf: (item: T) => number,
): { decade: number; items: T[] }[] {
  const groups: { decade: number; items: T[] }[] = []
  for (const item of items) {
    const decade = Math.floor(yearOf(item) / 10) * 10
    const group = groups.find((g) => g.decade === decade)
    if (group) group.items.push(item)
    else groups.push({ decade, items: [item] })
  }
  return groups
}

/** Menções honrosas são guardadas uma por linha. */
export function splitHonorableMentions(
  value: string | null | undefined,
): string[] {
  return (value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/** Posição da categoria na ordem oficial (categorias desconhecidas vão para o fim). */
export function categoryOrder(category: string): number {
  const index = (BEPIS_CATEGORIES as readonly string[]).indexOf(category)
  return index === -1 ? BEPIS_CATEGORIES.length : index
}

/** URL da capa no IGDB. `cover_small` = 90×128, `cover_big` = 264×374. */
export function igdbCoverUrl(
  imageId: string,
  size: 'cover_small' | 'cover_big' = 'cover_big',
) {
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`
}
