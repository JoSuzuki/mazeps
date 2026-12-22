import type { PrismaClient } from '~/generated/prisma/client'
import { sendEventAnnouncementEmails } from '~/services/email'

export const ANNOUNCEMENT_MAX_LENGTH = 2000
/** Evita aviso repetido sem querer (duplo clique, recarregar a página). */
const MIN_SECONDS_BETWEEN_ANNOUNCEMENTS = 60

/**
 * Envia o aviso de um admin para quem fez pré check-in no evento:
 * - aviso no site (ponto na foto de perfil) para todos que não pediram para sair;
 * - e-mail individual, com link "Não quero mais avisos deste evento".
 */
export async function sendEventAnnouncement(
  prisma: PrismaClient,
  {
    eventId,
    message,
    sentById,
    origin,
  }: { eventId: number; message: string; sentById: number; origin: string },
): Promise<
  | { ok: true; notified: number; emailed: number; emailError?: string }
  | { ok: false; error: string }
> {
  const text = message.trim()
  if (!text) return { ok: false, error: 'Escreva a mensagem do aviso.' }
  if (text.length > ANNOUNCEMENT_MAX_LENGTH) {
    return {
      ok: false,
      error: `O aviso pode ter no máximo ${ANNOUNCEMENT_MAX_LENGTH} caracteres.`,
    }
  }

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, name: true },
  })
  if (!event) return { ok: false, error: 'Evento não encontrado.' }

  const last = await prisma.eventAnnouncement.findFirst({
    where: { eventId },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })
  if (
    last &&
    Date.now() - last.createdAt.getTime() <
      MIN_SECONDS_BETWEEN_ANNOUNCEMENTS * 1000
  ) {
    return {
      ok: false,
      error:
        'Um aviso acabou de ser enviado. Espere um minuto antes de mandar outro.',
    }
  }

  const preCheckIns = await prisma.eventPreCheckIn.findMany({
    where: { eventId, emailOptOut: false },
    select: {
      unsubscribeToken: true,
      user: { select: { id: true, email: true, nickname: true } },
    },
  })
  if (preCheckIns.length === 0) {
    return {
      ok: false,
      error: 'Ninguém fez pré check-in ainda (ou todos saíram).',
    }
  }

  const eventPath = `/events/${event.id}`
  await prisma.notification.createMany({
    data: preCheckIns.map(({ user }) => ({
      userId: user.id,
      title: event.name,
      body: text,
      link: eventPath,
      eventId: event.id,
    })),
  })

  const { sent, error } = await sendEventAnnouncementEmails({
    eventName: event.name,
    eventUrl: `${origin}${eventPath}`,
    message: text,
    recipients: preCheckIns
      .filter(({ user }) => user.email)
      .map(({ user, unsubscribeToken }) => ({
        email: user.email,
        nickname: user.nickname,
        unsubscribeUrl: `${origin}/avisos/sair/${unsubscribeToken}`,
      })),
  })

  await prisma.eventAnnouncement.create({
    data: {
      eventId,
      sentById,
      message: text,
      notifiedCount: preCheckIns.length,
      emailCount: sent,
    },
  })

  return {
    ok: true,
    notified: preCheckIns.length,
    emailed: sent,
    emailError: error,
  }
}
