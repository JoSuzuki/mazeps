import type { PrismaClient } from '~/generated/prisma/client'

/** Sala esperando jogador some depois deste tempo sem nenhuma mudança. */
export const ROOM_IDLE_MINUTES = 20

/**
 * Partida de Duo Regna terminada fica aberta para revanche. Sem ninguém pedir
 * revanche por este tempo, a sala é apagada (senão os jogadores ficam presos
 * nela ao abrir a lista de salas).
 */
export const FINISHED_ROOM_MINUTES = 30

/** No máximo uma limpeza por minuto, para não escrever no banco a cada visita. */
const CHECK_EVERY_MS = 60_000
let lastCheck = 0

/**
 * Apaga as salas de Santorini e Duo Regna que estão esperando jogador
 * há mais de ROOM_IDLE_MINUTES sem nenhuma mudança (ninguém entrou,
 * ninguém começou a partida). Partidas em andamento não são tocadas.
 * Nunca lança erro: se falhar, tenta de novo na próxima visita.
 */
export async function expireIdleRooms(prisma: PrismaClient) {
  const now = Date.now()
  if (now - lastCheck < CHECK_EVERY_MS) return
  lastCheck = now

  const cutoff = new Date(now - ROOM_IDLE_MINUTES * 60_000)
  const finishedCutoff = new Date(now - FINISHED_ROOM_MINUTES * 60_000)
  try {
    const [santorini, duoRegna, duoRegnaFinished] = await Promise.all([
      prisma.$executeRaw`DELETE FROM "SantoriniRoom" WHERE "status" = 'WAITING' AND "updatedAt" < ${cutoff}`,
      prisma.$executeRaw`DELETE FROM "DuoRegnaRoom" WHERE "status" = 'WAITING' AND "updatedAt" < ${cutoff}`,
      prisma.$executeRaw`DELETE FROM "DuoRegnaRoom" WHERE "status" = 'FINISHED' AND "updatedAt" < ${finishedCutoff}`,
    ])
    if (santorini + duoRegna + duoRegnaFinished > 0) {
      console.info(
        `[salas] expiradas: ${santorini} Santorini e ${duoRegna} Duo Regna paradas, ${duoRegnaFinished} Duo Regna terminadas`,
      )
    }
  } catch (error) {
    lastCheck = 0
    console.error('[salas] falha ao expirar salas paradas', error)
  }
}
