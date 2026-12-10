import type { PrismaClient } from '~/generated/prisma/client'
import { Role } from '~/generated/prisma/enums'

type SessionUser = { id: number; role: string } | null | undefined

/**
 * Permissões do Prêmio BEPIS, sempre lidas do banco (a tag pode mudar
 * sem a pessoa sair e entrar de novo).
 * - Crítico (isCritic): escreve e publica as próprias críticas.
 * - Admin: tudo que o crítico faz + ocultar críticas de qualquer pessoa.
 */
export async function getBepisAccess(prisma: PrismaClient, user: SessionUser) {
  if (!user) return { canWrite: false, isAdmin: false }
  const isAdmin = user.role === Role.ADMIN
  if (isAdmin) return { canWrite: true, isAdmin: true }
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { isCritic: true },
  })
  return { canWrite: Boolean(row?.isCritic), isAdmin: false }
}
