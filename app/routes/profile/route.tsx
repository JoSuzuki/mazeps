import { data, redirect } from 'react-router'
import type { Route } from './+types/route'
import NotificationsList from '~/components/notifications/notifications-list'
import { ProfilePage } from '~/components/profile-page/profile-page.component'
import { loadProfilePageData } from '~/lib/profile-page-data'

export async function loader({ context }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')

  const profileData = await loadProfilePageData(
    context.prisma,
    context.currentUser.id,
  )
  if (!profileData) return redirect('/login')

  // Avisos dos eventos: mostra os últimos e marca os novos como vistos
  // (some o ponto da foto de perfil).
  let notifications: Array<{
    id: number
    createdAt: Date
    title: string
    body: string
    link: string | null
    readAt: Date | null
  }> = []
  try {
    notifications = await context.prisma.notification.findMany({
      where: { userId: context.currentUser.id },
      orderBy: { createdAt: 'desc' },
      take: 15,
      select: {
        id: true,
        createdAt: true,
        title: true,
        body: true,
        link: true,
        readAt: true,
      },
    })
    if (notifications.some((item) => !item.readAt)) {
      await context.prisma.notification.updateMany({
        where: { userId: context.currentUser.id, readAt: null },
        data: { readAt: new Date() },
      })
    }
  } catch (error) {
    console.error('[perfil] falha ao carregar avisos', error)
  }

  return {
    ...profileData,
    notifications: notifications.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      title: item.title,
      body: item.body,
      link: item.link,
      isNew: !item.readAt,
    })),
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!context.currentUser) return redirect('/login')

  const formData = await request.formData()
  const intent = formData.get('_action')

  // Apagar avisos: só os da própria pessoa (o userId vem da sessão).
  if (intent === 'dismissNotification') {
    const id = Number(formData.get('id'))
    if (!Number.isInteger(id) || id <= 0) {
      return data({ error: 'Aviso inválido' }, { status: 400 })
    }
    await context.prisma.notification.deleteMany({
      where: { id, userId: context.currentUser.id },
    })
    return { ok: true as const }
  }
  if (intent === 'clearNotifications') {
    await context.prisma.notification.deleteMany({
      where: { userId: context.currentUser.id },
    })
    return { ok: true as const }
  }

  if (intent !== 'updateNewsEmails') {
    return data({ error: 'Ação inválida' }, { status: 400 })
  }

  const newsletterSubscribed = formData.get('newsletterSubscribed') === 'on'

  // Só o utilizador da sessão altera o próprio registo (não há userId no form).
  await context.prisma.user.update({
    where: { id: context.currentUser.id },
    data: { newsletterSubscribed },
  })

  return { ok: true as const }
}

export default function Route({ loaderData }: Route.ComponentProps) {
  return (
    <ProfilePage
      loaderData={loaderData}
      topSlot={<NotificationsList items={loaderData.notifications} />}
    />
  )
}
