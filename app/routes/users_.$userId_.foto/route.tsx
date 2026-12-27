import { data, redirect } from 'react-router'
import type {Route} from './+types/route';
import {
  deleteAvatarFile,
  isUploadedAvatar,
  saveAvatarFile,
} from '~/lib/avatar-upload.server'

/** Rota só de ações: enviar (Admin+) ou remover (Admin+ ou a própria pessoa). */
export function loader({ params }: Route.LoaderArgs) {
  return redirect(`/users/${params.userId}/edit`)
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const actor = context.currentUser
  if (!actor) throw data('Entre para continuar', { status: 401 })
  const userId = Number(params.userId)
  const target = await context.prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, avatarUrl: true },
  })
  if (!target) throw data('Usuário não encontrado', { status: 404 })

  const formData = await request.formData()
  const intent = formData.get('intent')
  const isOwner = Boolean(actor.isOwner)

  if (intent === 'upload') {
    if (!isOwner) {
      throw data('Só o Admin+ envia fotos de perfil', { status: 403 })
    }
    const file = formData.get('photo')
    if (!(file instanceof File) || file.size === 0) {
      return { error: 'Escolha uma foto.' }
    }
    let url: string
    try {
      url = await saveAvatarFile(file)
    } catch (error) {
      return { error: (error as Error).message }
    }
    await context.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: url },
    })
    await deleteAvatarFile(target.avatarUrl)
    return { ok: true as const, avatarUrl: url }
  }

  if (intent === 'remove') {
    if (!isOwner && actor.id !== userId) {
      throw data('Você não pode mexer nesta foto', { status: 403 })
    }
    await context.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
    })
    if (isUploadedAvatar(target.avatarUrl)) {
      await deleteAvatarFile(target.avatarUrl)
    }
    return { ok: true as const, avatarUrl: null }
  }

  throw data('Ação inválida', { status: 400 })
}
