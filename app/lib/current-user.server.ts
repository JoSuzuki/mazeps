import type { PrismaClient } from '~/generated/prisma/client'
import type { CurrentUser } from '~/services/session'

/*
 * A sessão (cookie) guarda os dados da pessoa no login. Para que mudanças de
 * função (admin, staff, apoiador...) valham sem precisar sair e entrar de novo,
 * os dados são relidos do banco — com um cache curto para não consultar o banco
 * em toda requisição.
 */
const CACHE_MS = 30_000

type Fresh = Pick<
  CurrentUser,
  'name' | 'nickname' | 'email' | 'role' | 'isSupporter' | 'isOwner'
> | null

const cache = new Map<number, { at: number; data: Fresh }>()

/** Chame depois de mudar os dados de alguém (ex.: admin editou a função). */
export function forgetCurrentUser(userId: number) {
  cache.delete(userId)
}

/**
 * Devolve a pessoa da sessão com os dados atuais do banco.
 * `null` se a conta não existe mais (aí a pessoa é tratada como deslogada).
 */
export async function refreshCurrentUser(
  prisma: PrismaClient,
  sessionUser: CurrentUser,
): Promise<CurrentUser | null> {
  const id = Number(sessionUser.id)
  const now = Date.now()
  let entry = cache.get(id)
  if (!entry || now - entry.at > CACHE_MS) {
    try {
      const data = await prisma.user.findUnique({
        where: { id },
        select: {
          name: true,
          nickname: true,
          email: true,
          role: true,
          isSupporter: true,
          isOwner: true,
        },
      })
      entry = { at: now, data }
      cache.set(id, entry)
      if (cache.size > 5000) cache.clear()
    } catch (error) {
      // Banco fora do ar: segue com os dados da sessão.
      console.error('[sessão] falha ao atualizar usuário', error)
      return {
        ...sessionUser,
        id,
        isSupporter: Boolean(sessionUser.isSupporter),
      }
    }
  }
  if (!entry.data) return null
  return { ...sessionUser, id, ...entry.data }
}
