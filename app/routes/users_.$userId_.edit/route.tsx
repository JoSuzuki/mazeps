import { useState } from 'react'
import { data, Form, redirect } from 'react-router'
import type { Route } from './+types/route'
import AvatarUploadPanel from '~/components/avatar-upload/avatar-upload-panel'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import LinkButton from '~/components/link-button/link-button.component'
import TextInput from '~/components/text-input/text-input.component'
import ThemedCheckbox from '~/components/themed-checkbox/themed-checkbox.component'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import { Role } from '~/generated/prisma/enums'
import { getAvatarUrl } from '~/lib/avatar'
import { deleteAvatarFile } from '~/lib/avatar-upload.server'
import { isPrismaMissingDbColumnError } from '~/lib/prisma-missing-column.server'
import { forgetCurrentUser } from '~/lib/current-user.server'

const CONFIRM_DELETE_TEXT = 'EXCLUIR'

export async function loader({ context, params }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')
  if (
    context.currentUser.role !== Role.ADMIN &&
    context.currentUser.id !== Number(params.userId)
  ) {
    return redirect('/')
  }

  const userId = Number(params.userId)
  let user
  try {
    user = await context.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    })
  } catch (e) {
    if (!isPrismaMissingDbColumnError(e)) throw e
    const u = await context.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      omit: { isSupporter: true, isCritic: true },
    })
    user = { ...u, isSupporter: false, isCritic: false }
  }

  // Admin+: só a própria pessoa edita o perfil dela.
  if (user.isOwner && context.currentUser.id !== user.id) {
    return redirect(`/users/${user.id}`)
  }

  return {
    user,
    currentUser: context.currentUser,
    avatarDisplayUrl: getAvatarUrl(user.avatarUrl, user.email),
    hasCustomPhoto: Boolean(user.avatarUrl?.trim()),
  }
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { user, currentUser, avatarDisplayUrl, hasCustomPhoto } = loaderData
  const isAdmin = currentUser.role === Role.ADMIN
  const actorIsOwner = Boolean(currentUser.isOwner)
  // Só o Admin+ dá ou tira a função de admin.
  const roleLocked = !actorIsOwner && user.role === Role.ADMIN
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const canDeleteUser = isAdmin && currentUser.id !== user.id && !user.isOwner

  return (
    <>
      <BackButtonPortal to={`/users/${user.id}`} />
      <Center>
        <div className="mx-auto max-w-xl px-6 py-10">
          <header className="mb-10">
            <h1 className="font-brand text-3xl tracking-wide">
              Editar usuário
            </h1>
            <p className="text-foreground/70 mt-2">
              Atualize as informações de{' '}
              <SupporterNameDisplay
                name={user.name}
                isSupporter={user.isSupporter}
                className="inline-flex max-w-full align-baseline"
              />
              .
            </p>
          </header>

          <Form method="post" className="space-y-8">
            {/* Dados básicos */}
            <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Dados
              </h2>
              <div className="flex items-center gap-4 pb-5">
                <div className="border-foreground/20 bg-foreground/5 flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 text-xl font-semibold">
                  {getInitials(user.name)}
                </div>
                <div>
                  <p className="font-medium">
                    <SupporterNameDisplay
                      name={user.name}
                      isSupporter={user.isSupporter}
                      nameClassName="font-medium"
                    />
                  </p>
                  <p className="text-foreground/50 text-sm">
                    <SupporterNameDisplay
                      name={`@${user.nickname}`}
                      isSupporter={user.isSupporter}
                      nameClassName="text-sm text-foreground/50"
                    />
                  </p>
                </div>
              </div>
              <div className="space-y-5">
                <TextInput
                  id="name"
                  name="name"
                  label="Nome"
                  type="text"
                  required={true}
                  defaultValue={user.name}
                />
                <TextInput
                  id="email"
                  name="email"
                  label="Email"
                  type="email"
                  required={true}
                  defaultValue={user.email}
                />
                <TextInput
                  id="nickname"
                  name="nickname"
                  label="Apelido"
                  type="text"
                  required={true}
                  defaultValue={user.nickname}
                />
              </div>
            </section>

            {/* Permissões (apenas ADMIN) */}
            {isAdmin && (
              <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
                <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                  Permissões
                </h2>
                <div className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Role
                    </label>
                    <div className="flex flex-wrap gap-3">
                      {[
                        { value: Role.USER, label: 'Usuário' },
                        { value: Role.STAFF, label: 'Staff' },
                        { value: Role.ADMIN, label: 'Admin' },
                      ].map((opt) => {
                        const optionDisabled =
                          roleLocked ||
                          (user.isOwner && opt.value !== Role.ADMIN) ||
                          (!actorIsOwner && opt.value === Role.ADMIN)
                        return (
                          <label
                            key={opt.value}
                            className={`flex items-center rounded-xl border-2 px-4 py-2.5 transition-all ${
                              optionDisabled
                                ? 'cursor-not-allowed opacity-45'
                                : 'cursor-pointer'
                            } ${
                              user.role === opt.value
                                ? 'border-primary bg-primary/10'
                                : 'border-foreground/10 hover:border-foreground/20'
                            }`}
                          >
                            <input
                              type="radio"
                              name="role"
                              value={opt.value}
                              className="sr-only"
                              defaultChecked={user.role === opt.value}
                              disabled={optionDisabled}
                            />
                            <span className="text-sm font-medium">
                              {opt.label}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                    {!actorIsOwner && (
                      <p className="text-foreground/55 mt-2 text-xs">
                        {roleLocked
                          ? 'Só o Admin+ pode mudar a função de um admin.'
                          : 'Só o Admin+ pode tornar alguém admin.'}
                      </p>
                    )}
                  </div>
                  <label className="border-foreground/10 hover:bg-foreground/5 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors">
                    <ThemedCheckbox
                      name="isCritic"
                      value="on"
                      defaultChecked={user.isCritic}
                    />
                    <span className="text-sm">
                      Crítico (pode escrever e publicar no Prêmio BEPIS)
                    </span>
                  </label>
                  <label className="border-foreground/10 hover:bg-foreground/5 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors">
                    <ThemedCheckbox
                      name="isSupporter"
                      value="on"
                      defaultChecked={user.isSupporter}
                    />
                    <span className="text-sm">
                      Apoiador (tag pública; sem funções extras por enquanto)
                    </span>
                  </label>
                </div>
              </section>
            )}

            {isAdmin && (
              <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
                <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                  E-mail com novidades
                </h2>
                <label className="border-foreground/10 hover:bg-foreground/5 flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors">
                  <ThemedCheckbox
                    name="newsletterSubscribed"
                    value="on"
                    defaultChecked={user.newsletterSubscribed}
                  />
                  <span className="text-sm">
                    Deseja receber e-mails com novidades
                  </span>
                </label>
              </section>
            )}

            {/* Excluir usuário (apenas ADMIN, não pode excluir a si mesmo) */}
            {canDeleteUser && (
              <section className="border-error/30 bg-error/10 rounded-2xl border p-6 shadow-sm">
                <h2 className="text-error mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
                  Zona de perigo
                </h2>
                <p className="text-error mb-4 text-sm">
                  Excluir este usuário é irreversível. Todos os dados associados
                  serão removidos.
                </p>
                <Button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(true)
                    setDeleteConfirmText('')
                  }}
                  className="border-error/40 bg-error text-on-error hover:bg-error/90"
                >
                  Excluir usuário
                </Button>
              </section>
            )}

            {/* Ações */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
              {isAdmin && (
                <LinkButton
                  to={`/users/${user.id}/profile-preview`}
                  styleType="secondary"
                  className="order-3 w-full sm:order-1 sm:mr-auto sm:w-auto"
                  viewTransition
                >
                  Ver perfil como utilizador
                </LinkButton>
              )}
              <LinkButton
                to={`/users/${user.id}`}
                styleType="secondary"
                className="order-2 sm:order-2"
                viewTransition
              >
                Cancelar
              </LinkButton>
              <Button type="submit" className="order-1 sm:order-3">
                Salvar alterações
              </Button>
            </div>
          </Form>

          {actorIsOwner && (
            <section className="border-foreground/10 bg-background/60 mt-8 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                ★ Foto de perfil
              </h2>
              <AvatarUploadPanel
                userId={user.id}
                name={user.name}
                displayUrl={avatarDisplayUrl}
                hasCustomPhoto={hasCustomPhoto}
              />
            </section>
          )}

          {/* Modal de confirmação de exclusão */}
          {showDeleteModal && canDeleteUser && (
            <div
              className="bg-background/80 fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setShowDeleteModal(false)}
            >
              <div
                className="border-foreground/10 bg-background max-w-md rounded-2xl border p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-brand text-error text-xl">
                  Excluir usuário?
                </h3>
                <p className="text-foreground/80 mt-3">
                  Esta ação é irreversível. Para confirmar, digite{' '}
                  <strong className="font-mono">{CONFIRM_DELETE_TEXT}</strong>{' '}
                  abaixo:
                </p>
                <Form
                  method="post"
                  action={`/users/${user.id}/edit`}
                  className="mt-4 space-y-4"
                >
                  <input type="hidden" name="intent" value="delete-user" />
                  <input
                    type="text"
                    name="confirmDelete"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder={CONFIRM_DELETE_TEXT}
                    className="border-foreground/20 bg-background placeholder:text-foreground/40 focus:border-error focus:ring-error/20 w-full rounded-xl border px-4 py-3 font-mono uppercase placeholder:normal-case focus:ring-2 focus:outline-none"
                    autoComplete="off"
                  />
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      styleType="secondary"
                      onClick={() => setShowDeleteModal(false)}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={deleteConfirmText !== CONFIRM_DELETE_TEXT}
                      className="bg-error text-on-error hover:bg-error/90 disabled:hover:bg-error/90 flex-1 disabled:opacity-50"
                    >
                      Excluir
                    </Button>
                  </div>
                </Form>
              </div>
            </div>
          )}
        </div>
      </Center>
    </>
  )
}

export async function action({ context, request, params }: Route.ActionArgs) {
  if (!context.currentUser) {
    return data({
      error: 'É necessário estar logado para atualizar seus dados',
    })
  }

  const formData = await request.formData()
  const intent = formData.get('intent') as string | null

  const targetId = Number(params.userId)
  const actorIsOwner = Boolean(context.currentUser.isOwner)
  const target = await context.prisma.user.findUnique({
    where: { id: targetId },
    select: { role: true, isOwner: true },
  })
  if (!target) return data({ error: 'Usuário não encontrado' })
  // Só admins editam outras pessoas; e só o Admin+ edita o próprio perfil dele.
  if (
    context.currentUser.id !== targetId &&
    (context.currentUser.role !== Role.ADMIN || target.isOwner)
  ) {
    return data({ error: 'Você não pode editar este perfil' })
  }

  if (intent === 'delete-user') {
    if (context.currentUser.role !== Role.ADMIN) {
      return data({ error: 'Apenas administradores podem excluir usuários' })
    }
    if (target.isOwner) {
      return data({ error: 'A conta Admin+ não pode ser excluída' })
    }
    const userId = Number(params.userId)
    if (context.currentUser.id === userId) {
      return data({ error: 'Você não pode excluir sua própria conta' })
    }
    const confirmDelete = (formData.get('confirmDelete') as string)
      ?.trim()
      .toUpperCase()
    if (confirmDelete !== CONFIRM_DELETE_TEXT) {
      return data({
        error: `Digite ${CONFIRM_DELETE_TEXT} para confirmar a exclusão`,
      })
    }

    const { avatarUrl: oldAvatar } =
      (await context.prisma.user.findUnique({
        where: { id: userId },
        select: { avatarUrl: true },
      })) ?? {}
    await context.prisma.$transaction(async (tx) => {
      const tournamentPlayerIds = (
        await tx.tournamentPlayer.findMany({
          where: { userId },
          select: { id: true },
        })
      ).map((p) => p.id)
      if (tournamentPlayerIds.length > 0) {
        await tx.matchResult.deleteMany({
          where: { playerId: { in: tournamentPlayerIds } },
        })
      }
      await tx.tournamentPlayer.deleteMany({ where: { userId } })
      await tx.eventParticipant.deleteMany({ where: { userId } })
      await tx.user.delete({ where: { id: userId } })
    })
    // Foto enviada para o site: apaga o arquivo junto com a conta.
    await deleteAvatarFile(oldAvatar)

    return redirect('/users')
  }

  const actorIsAdmin = context.currentUser.role === Role.ADMIN
  const userId = Number(params.userId)

  const shared = {
    name: formData.get('name') as string,
    email: formData.get('email') as string,
    nickname: formData.get('nickname') as string,
  }
  // Função: só o Admin+ dá ou tira "Admin". O Admin+ continua sempre admin.
  const requestedRole = (formData.get('role') as Role | null) ?? target.role
  let role = Object.values(Role).includes(requestedRole)
    ? requestedRole
    : target.role
  if (target.isOwner) role = Role.ADMIN
  else if (
    !actorIsOwner &&
    (target.role === Role.ADMIN || role === Role.ADMIN)
  ) {
    if (role !== target.role) {
      return data({ error: 'Só o Admin+ pode dar ou tirar a função de admin' })
    }
    role = target.role
  }

  const adminExtras = actorIsAdmin
    ? {
        role,
        isCritic: formData.get('isCritic') === 'on',
        isSupporter: formData.get('isSupporter') === 'on',
        newsletterSubscribed: formData.get('newsletterSubscribed') === 'on',
      }
    : null

  let user
  try {
    user = await context.prisma.user.update({
      where: { id: userId },
      data: adminExtras ? { ...shared, ...adminExtras } : shared,
    })
  } catch (e) {
    if (!adminExtras || !isPrismaMissingDbColumnError(e)) throw e
    user = await context.prisma.user.update({
      where: { id: userId },
      data: {
        ...shared,
        role: adminExtras.role,
        newsletterSubscribed: adminExtras.newsletterSubscribed,
      },
    })
  }
  // A nova função vale na hora, sem a pessoa precisar entrar de novo.
  forgetCurrentUser(user.id)

  return redirect(`/users/${user.id}`)
}
