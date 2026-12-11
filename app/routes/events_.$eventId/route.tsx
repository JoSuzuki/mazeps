import { useEffect, useRef, useState } from 'react'
import { data, useFetcher, redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import Link from '~/components/link/link.component'
import LinkButton from '~/components/link-button/link-button.component'
import { formatEventDateLong } from '~/lib/date'
import { EventStatus } from '~/lib/event-status'
import { EventType, Role } from '~/generated/prisma/enums'
import { getAvatarUrl } from '~/lib/avatar'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import EventAnnouncementPanel from '~/components/events/event-announcement-panel'
import PreCheckInButton from '~/components/events/pre-check-in-button'
import { getAppUrl } from '~/lib/app-url.server'
import { sendEventAnnouncement } from '~/lib/event-announcements.server'

export async function loader({ context, params }: Route.LoaderArgs) {
  const eventId = Number(params.eventId)
  const canSeeSecretEvents =
    context.currentUser?.role === Role.ADMIN ||
    context.currentUser?.role === Role.STAFF
  const isAdmin = context.currentUser?.role === Role.ADMIN

  const event = await context.prisma.event.findUniqueOrThrow({
    where: { id: eventId },
    include: {
      tournament: { select: { id: true } },
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              nickname: true,
              email: true,
              avatarUrl: true,
              isSupporter: true,
            },
          },
        },
      },
    },
  })

  // SECRETO: só ADMIN e STAFF podem ver
  if (event.status === EventStatus.SECRETO && !canSeeSecretEvents) {
    return redirect('/events')
  }

  // Non-admin users are redirected to the tournament page for tournament events
  if (
    event.type === EventType.TOURNAMENT &&
    event.tournament &&
    context.currentUser?.role !== Role.ADMIN
  ) {
    return redirect(`/tournaments/${event.tournament.id}`)
  }

  const currentParticipant = context.currentUser
    ? event.participants.find((p) => p.userId === context.currentUser!.id)
    : null

  // ADMIN pode adicionar em qualquer evento; STAFF só em eventos abertos
  const canAddParticipants =
    isAdmin ||
    (context.currentUser?.role === Role.STAFF &&
      event.status === EventStatus.ABERTO)

  const withAvatars = event.participants.map((p) => ({
    ...p,
    user: {
      ...p.user,
      avatarUrl: getAvatarUrl(p.user.avatarUrl, p.user.email, 40),
    },
  }))
  if (event.type === EventType.TOURNAMENT) {
    withAvatars.sort((a, b) => {
      const ap = a.tournamentPlace ?? 999
      const bp = b.tournamentPlace ?? 999
      if (ap !== bp) return ap - bp
      return a.user.name.localeCompare(b.user.name, 'pt-BR')
    })
  } else {
    withAvatars.sort((a, b) => Number(b.isChampion) - Number(a.isChampion))
  }

  const eventWithAvatars = {
    ...event,
    participants: withAvatars,
  }

  // Pré check-in (eventos EM BREVE): só avisos, não é participação.
  const myPreCheckIn = context.currentUser
    ? await context.prisma.eventPreCheckIn.findUnique({
        where: {
          eventId_userId: { eventId, userId: context.currentUser.id },
        },
        select: { id: true },
      })
    : null

  const [preCheckIns, announcements] = isAdmin
    ? await Promise.all([
        context.prisma.eventPreCheckIn.findMany({
          where: { eventId },
          orderBy: { createdAt: 'asc' },
          select: { emailOptOut: true, user: { select: { nickname: true } } },
        }),
        context.prisma.eventAnnouncement.findMany({
          where: { eventId },
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            createdAt: true,
            message: true,
            notifiedCount: true,
            emailCount: true,
            sentBy: { select: { nickname: true } },
          },
        }),
      ])
    : [[], []]

  return {
    event: eventWithAvatars,
    currentParticipant,
    currentUser: context.currentUser,
    isAdmin,
    canAddParticipants,
    hasPreCheckIn: Boolean(myPreCheckIn),
    preCheckIns: preCheckIns.map((item) => ({
      nickname: item.user.nickname,
      emailOptOut: item.emailOptOut,
    })),
    announcements: announcements.map((item) => ({
      id: item.id,
      createdAt: item.createdAt,
      message: item.message,
      notifiedCount: item.notifiedCount,
      emailCount: item.emailCount,
      sentBy: item.sentBy?.nickname ?? null,
    })),
  }
}

export async function action({ request, context, params }: Route.ActionArgs) {
  const formData = await request.formData()
  const intent = formData.get('intent') as string

  // Pré check-in: qualquer pessoa logada, só enquanto o evento está EM BREVE.
  if (intent === 'pre-check-in' || intent === 'cancel-pre-check-in') {
    if (!context.currentUser) return redirect('/login')
    const eventId = Number(params.eventId)
    const userId = context.currentUser.id
    if (intent === 'cancel-pre-check-in') {
      await context.prisma.eventPreCheckIn.deleteMany({
        where: { eventId, userId },
      })
      return { preCheckIn: false }
    }
    const event = await context.prisma.event.findUnique({
      where: { id: eventId },
      select: { status: true },
    })
    if (event?.status !== EventStatus.EM_BREVE) {
      return data(
        { error: 'O pré check-in só vale enquanto o evento está em breve.' },
        { status: 400 },
      )
    }
    await context.prisma.eventPreCheckIn.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: { eventId, userId },
      // Fazer de novo volta a receber avisos.
      update: { emailOptOut: false },
    })
    return { preCheckIn: true }
  }

  // Aviso do admin para quem fez pré check-in.
  if (intent === 'send-announcement') {
    if (context.currentUser?.role !== Role.ADMIN) {
      return data(
        { announcement: 'error' as const, error: 'Sem permissão.' },
        { status: 403 },
      )
    }
    const result = await sendEventAnnouncement(context.prisma, {
      eventId: Number(params.eventId),
      message: String(formData.get('message') ?? ''),
      sentById: context.currentUser.id,
      origin: getAppUrl(request),
    })
    return result.ok
      ? {
          announcement: 'sent' as const,
          notified: result.notified,
          emailed: result.emailed,
          emailError: result.emailError,
        }
      : { announcement: 'error' as const, error: result.error }
  }

  if (intent === 'add-participant') {
    const eventId = Number(params.eventId)
    const event = await context.prisma.event.findUniqueOrThrow({
      where: { id: eventId },
      select: {
        type: true,
        status: true,
        tournament: { select: { id: true } },
      },
    })

    const canAdd =
      context.currentUser?.role === Role.ADMIN ||
      (context.currentUser?.role === Role.STAFF &&
        event.status === EventStatus.ABERTO)
    if (!canAdd) {
      return data({ error: 'Não autorizado' })
    }

    const userId = Number(formData.get('userId'))

    await context.prisma.eventParticipant.upsert({
      where: { eventId_userId: { eventId, userId } },
      update: {},
      create: { eventId, userId },
    })

    if (event.type === 'TOURNAMENT' && event.tournament) {
      await context.prisma.tournamentPlayer.upsert({
        where: {
          tournamentId_userId: { tournamentId: event.tournament.id, userId },
        },
        update: {},
        create: { tournamentId: event.tournament.id, userId },
      })
    }

    return data({ success: true })
  }

  if (intent === 'remove-participant') {
    const participantId = Number(formData.get('participantId'))
    const eventId = Number(params.eventId)

    const participant = await context.prisma.eventParticipant.findUniqueOrThrow(
      {
        where: { id: participantId },
        select: {
          userId: true,
          event: {
            select: {
              type: true,
              status: true,
              tournament: { select: { id: true } },
            },
          },
        },
      },
    )

    const canRemove =
      context.currentUser?.role === Role.ADMIN ||
      (context.currentUser?.role === Role.STAFF &&
        participant.event.status === EventStatus.ABERTO)
    if (!canRemove) {
      return data({ error: 'Não autorizado' })
    }

    await context.prisma.eventParticipant.delete({
      where: { id: participantId },
    })

    if (
      participant.event.type === 'TOURNAMENT' &&
      participant.event.tournament
    ) {
      await context.prisma.tournamentPlayer.deleteMany({
        where: {
          tournamentId: participant.event.tournament.id,
          userId: participant.userId,
        },
      })
    }

    return data({ success: true })
  }

  if (intent === 'toggle-champion') {
    if (context.currentUser?.role !== Role.ADMIN) {
      return data({ error: 'Não autorizado' })
    }
    const eventId = Number(params.eventId)
    const participantId = Number(formData.get('participantId'))

    const event = await context.prisma.event.findUniqueOrThrow({
      where: { id: eventId },
      select: { type: true },
    })
    if (event.type !== EventType.GENERAL) {
      return data({ error: 'Só em eventos do tipo Evento' })
    }

    const p = await context.prisma.eventParticipant.findUniqueOrThrow({
      where: { id: participantId },
      select: { eventId: true, isChampion: true },
    })
    if (p.eventId !== eventId) {
      return data({ error: 'Inválido' })
    }

    await context.prisma.eventParticipant.update({
      where: { id: participantId },
      data: { isChampion: !p.isChampion },
    })

    return data({ success: true })
  }

  if (intent === 'set-tournament-place') {
    if (context.currentUser?.role !== Role.ADMIN) {
      return data({ error: 'Não autorizado' })
    }
    const eventId = Number(params.eventId)
    const participantId = Number(formData.get('participantId'))
    const rawPlace = (formData.get('place') as string) || ''

    const event = await context.prisma.event.findUniqueOrThrow({
      where: { id: eventId },
      select: { type: true },
    })
    if (event.type !== EventType.TOURNAMENT) {
      return data({ error: 'Só em eventos do tipo Torneio' })
    }

    const p = await context.prisma.eventParticipant.findUniqueOrThrow({
      where: { id: participantId },
      select: { eventId: true },
    })
    if (p.eventId !== eventId) {
      return data({ error: 'Inválido' })
    }

    if (rawPlace === '') {
      await context.prisma.eventParticipant.update({
        where: { id: participantId },
        data: { tournamentPlace: null },
      })
      return data({ success: true })
    }

    const place = Number(rawPlace)
    if (![1, 2, 3].includes(place)) {
      return data({ error: 'Colocação inválida' })
    }

    await context.prisma.$transaction([
      context.prisma.eventParticipant.updateMany({
        where: { eventId, tournamentPlace: place },
        data: { tournamentPlace: null },
      }),
      context.prisma.eventParticipant.update({
        where: { id: participantId },
        data: { tournamentPlace: place },
      }),
    ])

    return data({ success: true })
  }

  return data({ error: 'Ação inválida' })
}

const STATUS_STYLES = {
  [EventStatus.SECRETO]: 'bg-warning/15 text-warning border-warning/30',
  [EventStatus.ABERTO]: 'bg-success/15 text-success border-success/30',
  [EventStatus.ENCERRADO]: 'bg-error/15 text-error border-error/30',
  [EventStatus.EM_BREVE]: 'bg-accent text-on-accent border-accent',
} as const

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function TrophyIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  )
}

const PODIUM_LABELS: Record<number, string> = {
  1: '1º Lugar',
  2: '2º Lugar',
  3: '3º Lugar',
}

function ParticipantRow({
  participant,
  canAddParticipants,
  canToggleChampion,
  canSetTournamentPlace,
  fetcher,
  championFetcher,
  placeFetcher,
}: {
  participant: {
    id: number
    isChampion: boolean
    tournamentPlace: number | null
    user: { name: string; avatarUrl?: string | null; isSupporter: boolean }
    userId: number
  }
  canAddParticipants: boolean
  canToggleChampion: boolean
  canSetTournamentPlace: boolean
  fetcher: ReturnType<typeof useFetcher>
  championFetcher: ReturnType<typeof useFetcher>
  placeFetcher: ReturnType<typeof useFetcher>
}) {
  const [avatarError, setAvatarError] = useState(false)
  const avatarUrl = participant.user.avatarUrl
  const showImg = avatarUrl && !avatarError
  const isChampion = participant.isChampion
  const place = participant.tournamentPlace
  const isPodium = place === 1 || place === 2 || place === 3

  const podiumRowClass =
    place === 1
      ? 'border-2 border-warning/80 bg-gradient-to-br from-warning/25 via-warning/15 to-warning/20 shadow-[0_0_28px_-4px_rgba(234,179,8,0.5)] ring-1 ring-warning/50'
      : place === 2
        ? 'border-2 border-foreground/70 bg-gradient-to-br from-foreground/40 via-foreground/6 to-foreground/25 shadow-[0_0_24px_-4px_rgba(148,163,184,0.45)] ring-1 ring-foreground/50'
        : place === 3
          ? 'border-2 border-warning/50 bg-gradient-to-br from-warning/30 via-warning/15 to-warning/20 shadow-[0_0_24px_-4px_rgba(194,65,12,0.35)] ring-1 ring-warning/40'
          : ''

  return (
    <li
      className={`relative flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 transition-colors ${
        isChampion
          ? 'border-warning/70 from-warning/15 via-warning/10 to-warning/10 ring-warning/40 border-2 bg-gradient-to-br shadow-[0_0_24px_-4px_rgba(245,158,11,0.45)] ring-1 dark:shadow-[0_0_28px_-4px_rgba(251,191,36,0.35)]'
          : isPodium
            ? podiumRowClass
            : 'hover:bg-foreground/5 rounded-lg'
      }`}
    >
      {isChampion && (
        <span
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-30 motion-reduce:hidden"
          aria-hidden
        >
          <span className="via-surface/40 absolute top-0 -left-full h-full w-1/2 skew-x-12 [animation:champion-shimmer_2.5s_ease-in-out_infinite] bg-gradient-to-r from-transparent to-transparent motion-reduce:animate-none" />
        </span>
      )}
      <div className="relative z-[1] flex min-w-0 flex-1 items-center gap-3">
        {showImg ? (
          <img
            src={avatarUrl}
            alt=""
            width={isChampion || isPodium ? 40 : 32}
            height={isChampion || isPodium ? 40 : 32}
            className={`ring-offset-background shrink-0 rounded-full object-cover ring-2 ring-offset-2 ${
              isChampion
                ? 'ring-warning h-10 w-10'
                : isPodium
                  ? place === 1
                    ? 'ring-warning h-10 w-10'
                    : place === 2
                      ? 'ring-foreground/30 h-10 w-10'
                      : 'ring-warning h-10 w-10'
                  : 'h-8 w-8'
            }`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setAvatarError(true)}
          />
        ) : (
          <div
            className={`bg-foreground/10 flex shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              isChampion
                ? 'ring-warning ring-offset-background h-10 w-10 ring-2 ring-offset-2'
                : isPodium
                  ? place === 1
                    ? 'ring-warning ring-offset-background h-10 w-10 ring-2 ring-offset-2'
                    : place === 2
                      ? 'ring-foreground/30 ring-offset-background h-10 w-10 ring-2 ring-offset-2'
                      : 'ring-warning ring-offset-background h-10 w-10 ring-2 ring-offset-2'
                  : 'h-8 w-8'
            }`}
          >
            {getInitials(participant.user.name)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <SupporterNameDisplay
              name={participant.user.name}
              isSupporter={participant.user.isSupporter}
              nameClassName={`line-clamp-2 font-medium ${
                isChampion
                  ? 'font-brand text-lg tracking-wide text-warning'
                  : isPodium
                    ? 'font-brand text-lg tracking-wide text-foreground'
                    : ''
              }`}
            />
            {isChampion && (
              <span className="border-warning/50 bg-warning/25 text-warning inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase shadow-sm">
                <TrophyIcon className="h-3.5 w-3.5" />
                Campeão
              </span>
            )}
            {place != null && place >= 1 && place <= 3 && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase shadow-sm ${
                  place === 1
                    ? 'border-warning/50 bg-warning/35 text-warning'
                    : place === 2
                      ? 'border-foreground/50 bg-foreground/50 text-foreground'
                      : 'border-warning/40 bg-warning/30 text-warning'
                }`}
              >
                <TrophyIcon className="h-3.5 w-3.5" />
                {PODIUM_LABELS[place]}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="relative z-[1] flex shrink-0 flex-wrap items-center gap-2">
        {canSetTournamentPlace && (
          <placeFetcher.Form method="post" className="flex flex-col">
            <input type="hidden" name="intent" value="set-tournament-place" />
            <input type="hidden" name="participantId" value={participant.id} />
            <label
              className="sr-only"
              htmlFor={`podium-place-${participant.id}`}
            >
              Colocação no pódio
            </label>
            <select
              id={`podium-place-${participant.id}`}
              name="place"
              defaultValue={place ?? ''}
              onChange={(e) => {
                e.currentTarget.form?.requestSubmit()
              }}
              className="border-foreground/20 bg-background text-foreground focus:border-primary focus:ring-primary/20 max-w-[11rem] rounded-lg border px-2 py-1.5 text-xs font-medium focus:ring-2 focus:outline-none"
            >
              <option value="">Sem colocação</option>
              <option value="1">1º lugar</option>
              <option value="2">2º lugar</option>
              <option value="3">3º lugar</option>
            </select>
          </placeFetcher.Form>
        )}
        {canToggleChampion && (
          <championFetcher.Form method="post">
            <input type="hidden" name="intent" value="toggle-champion" />
            <input type="hidden" name="participantId" value={participant.id} />
            <button
              type="submit"
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isChampion
                  ? 'border-warning/40 bg-warning/16 text-warning hover:bg-warning/80'
                  : 'border-foreground/20 bg-foreground/5 text-foreground/80 hover:border-warning/50 hover:bg-warning/10 hover:text-warning'
              }`}
            >
              {isChampion ? 'Remover campeão' : 'Marcar campeão'}
            </button>
          </championFetcher.Form>
        )}
        {canAddParticipants && (
          <fetcher.Form method="post" className="shrink-0">
            <input type="hidden" name="intent" value="remove-participant" />
            <input type="hidden" name="participantId" value={participant.id} />
            <button
              type="submit"
              className="text-error hover:text-error text-sm transition-colors hover:underline"
              onClick={(e) => {
                if (!confirm(`Remover ${participant.user.name}?`))
                  e.preventDefault()
              }}
            >
              Remover
            </button>
          </fetcher.Form>
        )}
      </div>
    </li>
  )
}

export default function Route({ loaderData, params }: Route.ComponentProps) {
  const fetcher = useFetcher()
  const championFetcher = useFetcher()
  const placeFetcher = useFetcher()
  const addParticipantFetcher = useFetcher()
  const {
    event,
    currentParticipant,
    currentUser,
    isAdmin,
    canAddParticipants,
    hasPreCheckIn,
    preCheckIns,
    announcements,
  } = loaderData

  const [searchQuery, setSearchQuery] = useState('')
  const [showResults, setShowResults] = useState(false)
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>()
  const searchFetcher = useFetcher()
  const searchResults =
    (
      searchFetcher.data as
        | {
            users?: Array<{
              id: number
              name: string
              nickname: string
              email: string
              isSupporter: boolean
            }>
          }
        | undefined
    )?.users ?? []
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (searchQuery.length < 2) return
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    searchTimeoutRef.current = setTimeout(() => {
      searchFetcher.load(
        `/events/${params.eventId}/search-users?q=${encodeURIComponent(searchQuery)}`,
      )
    }, 300)
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    }
  }, [searchQuery, params.eventId])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowResults(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const data = addParticipantFetcher.data as { success?: boolean } | undefined
    if (data?.success) {
      setSearchQuery('')
      setShowResults(false)
    }
  }, [addParticipantFetcher.data])

  const checkedIn =
    !!currentParticipant ||
    event.participants.some((p) => p.userId === currentUser?.id)

  return (
    <>
      <BackButtonPortal to="/events" />
      <Center>
        <div className="mx-auto max-w-xl px-6 py-10">
          {/* Header: badge + nome + ações */}
          <header className="mb-10 flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-8">
            {event.badgeFile && (
              <img
                src={event.badgeFile}
                alt={`Badge de ${event.name}`}
                className="border-foreground/10 h-32 w-32 shrink-0 rounded-2xl border object-contain shadow-md"
              />
            )}
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h1 className="font-brand text-3xl tracking-wide">
                {event.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <span
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                    STATUS_STYLES[event.status] ??
                    STATUS_STYLES[EventStatus.ABERTO]
                  }`}
                >
                  {event.status === EventStatus.SECRETO
                    ? 'Secreto'
                    : event.status === EventStatus.ABERTO
                      ? 'Aberto'
                      : event.status === EventStatus.EM_BREVE
                        ? 'Em breve'
                        : 'Encerrado'}
                </span>
                {event.type === EventType.TOURNAMENT && (
                  <span className="border-foreground/20 bg-foreground/5 rounded-full border px-4 py-1.5 text-sm font-medium tracking-wider uppercase">
                    Torneio
                  </span>
                )}
              </div>
              {(currentUser?.role === Role.ADMIN ||
                (currentUser?.role === Role.STAFF &&
                  event.status === EventStatus.ABERTO)) && (
                <div className="mt-4">
                  <LinkButton
                    styleType="secondary"
                    to={`/events/${params.eventId}/edit`}
                    viewTransition
                  >
                    Editar evento
                  </LinkButton>
                </div>
              )}
            </div>
          </header>

          {/* Link para torneio */}
          {event.type === EventType.TOURNAMENT && event.tournament && (
            <section className="mb-8">
              <Link
                to={`/tournaments/${event.tournament.id}`}
                viewTransition
                className="border-primary bg-primary/10 text-primary hover:bg-primary/20 flex items-center justify-center gap-3 rounded-2xl border-2 px-4 py-4 text-base font-semibold transition-colors sm:justify-center sm:px-8 sm:py-5 sm:text-lg"
              >
                <span className="text-center">Ir para tabela e mesas</span>
                <span className="text-primary/80 shrink-0">→</span>
              </Link>
            </section>
          )}

          {/* Data */}
          {event.date && (
            <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
                Data
              </h2>
              <p className="text-lg">{formatEventDateLong(event.date)}</p>
            </section>
          )}

          {/* Descrição */}
          {event.description && (
            <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-3 text-xs font-semibold tracking-[0.2em] uppercase">
                Descrição
              </h2>
              <p className="text-foreground/90 leading-relaxed whitespace-pre-wrap">
                {event.description}
              </p>
            </section>
          )}

          {/* Pré check-in (EM BREVE): avisos do evento, não é participação */}
          {event.status === EventStatus.EM_BREVE && !checkedIn && (
            <section className="border-accent/60 bg-background/60 mb-8 rounded-2xl border-2 p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
                Pré check-in
              </h2>
              <p className="text-foreground/80 mb-4">
                Quer ser avisado das novidades deste evento? Faça o pré check-in
                e receba os avisos no site e por e-mail.
              </p>
              <PreCheckInButton
                eventId={event.id}
                isLoggedIn={Boolean(currentUser)}
                done={hasPreCheckIn}
              />
            </section>
          )}

          {/* Admin: quem fez pré check-in + enviar aviso */}
          {isAdmin && event.status !== EventStatus.SECRETO && (
            <EventAnnouncementPanel
              eventId={event.id}
              preCheckIns={preCheckIns}
              announcements={announcements}
            />
          )}

          {/* Participação (check-in) */}
          {currentUser && !isAdmin && (
            <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Participação
              </h2>
              {checkedIn ? (
                <div className="flex items-center gap-3">
                  <span className="bg-success/15 text-success inline-flex h-10 w-10 items-center justify-center rounded-full">
                    ✓
                  </span>
                  <p className="font-medium">
                    Você está participando deste evento.
                  </p>
                </div>
              ) : event.status === EventStatus.ABERTO ? (
                <fetcher.Form
                  method="post"
                  action={`/events/${params.eventId}/check-in`}
                >
                  <Button type="submit">Fazer check-in</Button>
                </fetcher.Form>
              ) : event.status === EventStatus.EM_BREVE ? (
                <p className="text-foreground/70">
                  O check-in abre no dia do evento.
                </p>
              ) : (
                <p className="text-foreground/60">
                  As inscrições para este evento estão encerradas.
                </p>
              )}
            </section>
          )}

          {/* Lista de participantes */}
          <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
            <style>{`
              @keyframes champion-shimmer {
                0% { transform: translateX(0); }
                100% { transform: translateX(350%); }
              }
            `}</style>
            <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
              Participantes ({event.participants.length})
            </h2>
            {event.type === EventType.GENERAL &&
              isAdmin &&
              event.participants.length > 0 && (
                <p className="text-foreground/55 mb-3 text-sm">
                  Você pode destacar{' '}
                  <strong className="text-foreground/80">
                    um ou mais participantes
                  </strong>{' '}
                  como <strong className="text-foreground/80">campeões</strong>{' '}
                  na página pública.
                </p>
              )}
            {event.participants.length === 0 ? (
              <p className="text-foreground/50">Nenhum participante ainda.</p>
            ) : (
              <ul className="space-y-2">
                {event.participants.map((p) => (
                  <ParticipantRow
                    key={p.id}
                    participant={p}
                    canAddParticipants={canAddParticipants}
                    canToggleChampion={
                      isAdmin && event.type === EventType.GENERAL
                    }
                    canSetTournamentPlace={
                      isAdmin && event.type === EventType.TOURNAMENT
                    }
                    fetcher={fetcher}
                    championFetcher={championFetcher}
                    placeFetcher={placeFetcher}
                  />
                ))}
              </ul>
            )}
          </section>

          {/* Adicionar participante (ADMIN em qualquer evento, STAFF em eventos abertos) */}
          {canAddParticipants && (
            <section className="border-foreground/10 bg-background/60 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Adicionar participante
              </h2>
              <p className="text-foreground/60 mb-3 text-sm">
                Pesquise por nome, email ou apelido para adicionar.
              </p>
              <div ref={containerRef} className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setShowResults(true)
                  }}
                  onFocus={() =>
                    searchQuery.length >= 2 && setShowResults(true)
                  }
                  placeholder="Digite para buscar..."
                  className="border-foreground/20 bg-background focus:border-primary focus:ring-primary/20 w-full rounded-xl border px-4 py-3 text-base transition-colors focus:ring-2 focus:outline-none"
                />
                {showResults && searchQuery.length >= 2 && (
                  <ul className="border-foreground/10 bg-background absolute top-full right-0 left-0 z-10 mt-1 max-h-60 overflow-auto rounded-xl border shadow-lg">
                    {searchFetcher.state === 'loading' ? (
                      <li className="text-foreground/50 px-4 py-3">
                        Buscando...
                      </li>
                    ) : searchResults.length === 0 ? (
                      <li className="text-foreground/50 px-4 py-3">
                        Nenhum usuário encontrado.
                      </li>
                    ) : (
                      searchResults.map((user) => (
                        <li key={user.id}>
                          <addParticipantFetcher.Form method="post">
                            <input
                              type="hidden"
                              name="intent"
                              value="add-participant"
                            />
                            <input
                              type="hidden"
                              name="userId"
                              value={user.id}
                            />
                            <button
                              type="submit"
                              className="hover:bg-foreground/5 flex w-full min-w-0 flex-col gap-0.5 px-4 py-3 text-left transition-colors sm:flex-row sm:items-center sm:gap-2"
                            >
                              <span
                                className="line-clamp-2 min-w-0 font-medium"
                                title={user.name}
                              >
                                <SupporterNameDisplay
                                  name={user.name}
                                  isSupporter={user.isSupporter}
                                  nameClassName="font-medium"
                                />
                              </span>
                              <span
                                className="text-foreground/50 min-w-0 truncate text-sm"
                                title={`@${user.nickname}`}
                              >
                                <SupporterNameDisplay
                                  name={`@${user.nickname}`}
                                  isSupporter={user.isSupporter}
                                  nameClassName="text-sm text-foreground/50"
                                />
                              </span>
                              <span
                                className="text-foreground/40 min-w-0 truncate text-sm sm:ml-auto"
                                title={user.email}
                              >
                                {user.email}
                              </span>
                            </button>
                          </addParticipantFetcher.Form>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>
            </section>
          )}
        </div>
      </Center>
    </>
  )
}
