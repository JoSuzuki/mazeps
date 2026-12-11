import { useState } from 'react'
import { data, Form, redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import LinkButton from '~/components/link-button/link-button.component'
import TextInput from '~/components/text-input/text-input.component'
import { parseEventDate, toEventDateInputValue } from '~/lib/date'
import { EventStatus } from '~/lib/event-status'
import { Role, TournamentStatus } from '~/generated/prisma/enums'
import { AVAILABLE_BADGES } from '~/lib/badges'
import { normalizeImgurBadgeUrl } from '~/lib/imgur-badge-url'
import { resolveEventBadgeFile } from '~/lib/upload'

export async function loader({ context, params }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')

  const event = await context.prisma.event.findUniqueOrThrow({
    where: { id: Number(params.eventId) },
  })

  // ADMIN pode editar qualquer evento; STAFF só eventos abertos (não SECRETO)
  const canEdit =
    context.currentUser.role === Role.ADMIN ||
    (context.currentUser.role === Role.STAFF &&
      event.status === EventStatus.ABERTO)

  if (!canEdit) return redirect(`/events/${params.eventId}`)

  // Apenas ADMIN pode alterar status; STAFF não
  const canChangeStatus = context.currentUser.role === Role.ADMIN
  const isAdmin = context.currentUser.role === Role.ADMIN

  return { event, canChangeStatus, isAdmin }
}

export default function Route({
  loaderData,
  params,
  actionData,
}: Route.ComponentProps) {
  const { event, canChangeStatus, isAdmin } = loaderData
  const badgeOptions = [
    ...AVAILABLE_BADGES,
    ...(event.badgeFile &&
    !AVAILABLE_BADGES.some((b) => b.path === event.badgeFile)
      ? [{ label: 'Personalizado', path: event.badgeFile }]
      : []),
  ]
  const [selectedBadge, setSelectedBadge] = useState<string | null>(
    event.badgeFile,
  )
  const [selectedStatus, setSelectedStatus] = useState<string>(event.status)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const badgeImgurDefault =
    event.badgeFile && normalizeImgurBadgeUrl(event.badgeFile)
      ? event.badgeFile.trim()
      : ''

  return (
    <>
      <BackButtonPortal to={`/events/${params.eventId}`} />
      <Center>
        <div className="mx-auto max-w-xl px-6 py-10">
          <header className="mb-10">
            <h1 className="font-brand text-3xl tracking-wide">Editar evento</h1>
            <p className="text-foreground/70 mt-2">
              Atualize as informações de {event.name}.
            </p>
          </header>

          <Form method="post" className="space-y-8">
            {actionData && 'error' in actionData && actionData.error && (
              <p className="border-error/30 bg-error/10 text-error rounded-xl border px-4 py-3 text-sm">
                {actionData.error}
              </p>
            )}
            {/* Dados básicos */}
            <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Dados básicos
              </h2>
              <div className="space-y-5">
                <TextInput
                  id="name"
                  name="name"
                  label="Nome"
                  type="text"
                  required={true}
                  defaultValue={event.name}
                />
                <div>
                  <label className="block" htmlFor="description">
                    Descrição
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    className="border-foreground/20 bg-background focus:border-primary focus:ring-primary/20 mt-1 w-full rounded-xl border px-4 py-3 text-base transition-colors focus:ring-2 focus:outline-none"
                    rows={4}
                    placeholder="Descreva o evento..."
                    defaultValue={event.description ?? ''}
                  />
                </div>
                <TextInput
                  id="date"
                  name="date"
                  label="Data"
                  type="date"
                  required={false}
                  defaultValue={toEventDateInputValue(event.date)}
                />
              </div>
            </section>

            {/* Badge */}
            <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Badge
              </h2>
              <div className="flex flex-wrap gap-4">
                <label
                  className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-xl border-2 transition-all ${
                    selectedBadge === null
                      ? 'border-primary bg-primary/10'
                      : 'border-foreground/10 hover:border-foreground/20'
                  }`}
                >
                  <input
                    type="radio"
                    name="badgeFile"
                    value=""
                    className="sr-only"
                    checked={selectedBadge === null}
                    onChange={() => setSelectedBadge(null)}
                  />
                  <span className="text-foreground/50 text-xs">Nenhum</span>
                </label>
                {badgeOptions.map((badge) => (
                  <label
                    key={badge.path}
                    className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 transition-all ${
                      selectedBadge === badge.path
                        ? 'border-primary bg-primary/10 ring-primary/30 ring-2'
                        : 'border-foreground/10 hover:border-foreground/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="badgeFile"
                      value={badge.path}
                      className="sr-only"
                      checked={selectedBadge === badge.path}
                      onChange={() => setSelectedBadge(badge.path)}
                    />
                    <img
                      src={badge.path}
                      alt={badge.label}
                      title={badge.label}
                      className="h-full w-full object-contain p-1"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                <TextInput
                  id="badgeImgurUrl"
                  name="badgeImgurUrl"
                  label="Badge personalizada (link Imgur)"
                  type="text"
                  required={false}
                  defaultValue={badgeImgurDefault}
                  placeholder="https://i.imgur.com/…"
                />
                <p className="text-foreground/50 text-xs">
                  Para uma imagem própria, publique no Imgur e cole aqui um URL
                  https. Tem prioridade sobre a badge selecionada acima.
                </p>
              </div>
            </section>

            {/* Status (apenas ADMIN) */}
            {canChangeStatus ? (
              <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
                <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                  Status
                </h2>
                <div className="flex flex-wrap gap-3">
                  {[
                    {
                      value: EventStatus.SECRETO,
                      label: 'Secreto',
                      desc: 'Só admins veem',
                    },
                    {
                      value: EventStatus.EM_BREVE,
                      label: 'Em breve',
                      desc: 'Na home, sem check-in',
                    },
                    {
                      value: EventStatus.ABERTO,
                      label: 'Aberto',
                      desc: 'Inscrições abertas',
                    },
                    {
                      value: EventStatus.ENCERRADO,
                      label: 'Encerrado',
                      desc: 'Inscrições fechadas',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex min-w-[100px] flex-1 cursor-pointer flex-col rounded-xl border-2 px-4 py-3 transition-all ${
                        selectedStatus === opt.value
                          ? 'border-primary bg-primary/10'
                          : 'border-foreground/10 hover:border-foreground/20'
                      }`}
                    >
                      <input
                        type="radio"
                        name="status"
                        value={opt.value}
                        className="sr-only"
                        checked={selectedStatus === opt.value}
                        onChange={() => setSelectedStatus(opt.value)}
                      />
                      <span className="font-medium">{opt.label}</span>
                      <span className="text-foreground/50 mt-0.5 text-xs">
                        {opt.desc}
                      </span>
                    </label>
                  ))}
                </div>
              </section>
            ) : (
              <input type="hidden" name="status" value={event.status} />
            )}

            {/* Ações */}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <LinkButton
                to={`/events/${params.eventId}`}
                styleType="secondary"
                className="order-2 sm:order-1"
                viewTransition
              >
                Cancelar
              </LinkButton>
              <Button type="submit" className="order-1 sm:order-2">
                Salvar alterações
              </Button>
            </div>
          </Form>

          {/* Excluir evento (apenas ADMIN) */}
          {isAdmin && (
            <section className="border-error/30 bg-error/10 mt-12 rounded-2xl border p-6">
              <h2 className="text-error mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
                Zona de perigo
              </h2>
              <p className="text-error/90 mb-4 text-sm">
                Excluir um evento remove todos os participantes e, se for
                torneio, todo o histórico de partidas. Esta ação não pode ser
                desfeita.
              </p>
              <Button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="bg-error/15 text-error hover:bg-error/20"
              >
                Excluir evento
              </Button>
            </section>
          )}

          {/* Modal de confirmação */}
          {showDeleteConfirm && (
            <div
              className="bg-background/80 fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setShowDeleteConfirm(false)}
            >
              <div
                className="border-foreground/10 bg-background max-w-md rounded-2xl border p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-brand text-xl">Excluir evento?</h3>
                <p className="text-foreground/80 mt-3">
                  Tem certeza que deseja excluir <strong>{event.name}</strong>?
                  Todos os participantes e dados serão removidos
                  permanentemente.
                </p>
                <div className="mt-6 flex gap-3">
                  <Button
                    type="button"
                    styleType="secondary"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Form
                    method="post"
                    className="flex-1"
                    onSubmit={() => setShowDeleteConfirm(false)}
                  >
                    <input type="hidden" name="intent" value="delete" />
                    <Button
                      type="submit"
                      className="bg-error text-on-error hover:bg-error/90 w-full"
                    >
                      Sim, excluir
                    </Button>
                  </Form>
                </div>
              </div>
            </div>
          )}
        </div>
      </Center>
    </>
  )
}

export async function action({ request, context, params }: Route.ActionArgs) {
  if (!context.currentUser) {
    return data({ error: 'Não autorizado' })
  }

  const event = await context.prisma.event.findUniqueOrThrow({
    where: { id: Number(params.eventId) },
    select: { status: true, tournamentId: true, badgeFile: true },
  })

  const formData = await request.formData()
  const intent = formData.get('intent') as string | null

  if (intent === 'delete') {
    if (context.currentUser.role !== Role.ADMIN) {
      return data({ error: 'Apenas administradores podem excluir eventos' })
    }
    const eventId = Number(params.eventId)
    const tournamentId = event.tournamentId
    await context.prisma.event.delete({
      where: { id: eventId },
    })
    if (tournamentId) {
      await context.prisma.tournament.delete({
        where: { id: tournamentId },
      })
    }
    return redirect('/events')
  }

  const canEdit =
    context.currentUser.role === Role.ADMIN ||
    (context.currentUser?.role === Role.STAFF &&
      event.status === EventStatus.ABERTO)

  if (!canEdit) {
    return data({ error: 'Sem permissão para editar este evento' })
  }
  const name = formData.get('name') as string
  const description = (formData.get('description') as string) || null
  const dateRaw = formData.get('date') as string
  const badgeResult = await resolveEventBadgeFile(formData, {
    previousBadgeFile: event.badgeFile,
  })
  if (!badgeResult.ok) {
    return data({ error: badgeResult.error })
  }
  const badgeFile = badgeResult.badgeFile

  const statusRaw = formData.get('status') as string
  const validStatuses = [
    EventStatus.SECRETO,
    EventStatus.ABERTO,
    EventStatus.ENCERRADO,
    EventStatus.EM_BREVE,
  ]
  const status = validStatuses.includes(statusRaw) ? statusRaw : event.status
  const eventId = Number(params.eventId)

  await context.prisma.event.update({
    where: { id: eventId },
    data: {
      name,
      description,
      date: dateRaw ? parseEventDate(dateRaw) : null,
      badgeFile,
      status,
    },
  })

  if (status === EventStatus.ENCERRADO && event.tournamentId != null) {
    await context.prisma.tournament.update({
      where: { id: event.tournamentId },
      data: { status: TournamentStatus.TOURNAMENT_FINISHED },
    })
  }

  return redirect(`/events/${eventId}`)
}
