/** EventStatus - alinhado com o enum do Prisma schema */
export const EventStatus = {
  SECRETO: 'SECRETO',
  ABERTO: 'ABERTO',
  ENCERRADO: 'ENCERRADO',
  EM_BREVE: 'EM_BREVE',
} as const

export type EventStatus = (typeof EventStatus)[keyof typeof EventStatus]
