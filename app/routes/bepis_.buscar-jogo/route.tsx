import { data } from 'react-router'
import type { Route } from './+types/route'
import { getBepisAccess } from '~/lib/bepis-access.server'
import { isIgdbConfigured, searchIgdbGames } from '~/lib/igdb.server'

/**
 * Rota só de dados: GET /bepis/buscar-jogo?q=nome
 * Usada pelo formulário do Prêmio BEPIS (só críticos e admins).
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const access = await getBepisAccess(context.prisma, context.currentUser)
  if (!access.canWrite) throw data('Sem permissão', { status: 403 })

  if (!isIgdbConfigured()) {
    return { configured: false as const, games: [] }
  }
  const query = new URL(request.url).searchParams.get('q') ?? ''
  if (query.trim().length < 2) return { configured: true as const, games: [] }

  try {
    return { configured: true as const, games: await searchIgdbGames(query) }
  } catch (error) {
    console.error('[igdb] falha na busca', error)
    return { configured: true as const, games: [], error: true }
  }
}
