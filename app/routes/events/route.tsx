import { useFetcher } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import Link from '~/components/link/link.component'
import {
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_CHIP,
  UI_EYEBROW,
  UI_ICON_BADGE,
  UI_PAGE_TITLE,
  UI_SECTION_TITLE,
} from '~/components/ui/ui-styles'
import { EventType, Role } from '~/generated/prisma/enums'
import { formatEventDate } from '~/lib/date'
import { EventStatus } from '~/lib/event-status'

const eventInclude = (currentUser: { id: string } | null) => ({
  tournament: { select: { id: true, status: true } },
  ...(currentUser && {
    participants: {
      where: { userId: currentUser.id },
    },
  }),
})

export async function loader({ context }: Route.LoaderArgs) {
  const canSeeSecretEvents =
    context.currentUser?.role === Role.ADMIN ||
    context.currentUser?.role === Role.STAFF

  const closedStatusFilter = canSeeSecretEvents
    ? { status: { in: [EventStatus.ENCERRADO, EventStatus.SECRETO] as const } }
    : { status: EventStatus.ENCERRADO }

  const [openEvents, closedEvents] = await Promise.all([
    context.prisma.event.findMany({
      where: { status: { in: [EventStatus.ABERTO, EventStatus.EM_BREVE] } },
      orderBy: { date: 'desc' },
      include: eventInclude(context.currentUser),
    }),
    context.prisma.event.findMany({
      where: closedStatusFilter,
      orderBy: { date: 'desc' },
      include: eventInclude(context.currentUser),
    }),
  ])

  // Garantir mais recentes primeiro; eventos sem data vão para o final
  const sortByDateDesc = <T extends { date: Date | null }>(a: T, b: T) => {
    const timeA = a.date ? new Date(a.date).getTime() : 0
    const timeB = b.date ? new Date(b.date).getTime() : 0
    return timeB - timeA
  }
  openEvents.sort(sortByDateDesc)
  closedEvents.sort(sortByDateDesc)

  return {
    openEvents,
    closedEvents,
    currentUser: context.currentUser,
    canSeeSecretEvents,
  }
}

const EVENT_TYPE_LABEL: Record<EventType, string> = {
  [EventType.TOURNAMENT]: 'Torneio',
  [EventType.GENERAL]: 'Evento',
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <line x1="16" x2="16" y1="2" y2="6" />
      <line x1="8" x2="8" y1="2" y2="6" />
      <line x1="3" x2="21" y1="10" y2="10" />
    </svg>
  )
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const fetcher = useFetcher()

  type EventItem = (typeof loaderData.openEvents)[0]
  const getEventLink = (event: EventItem) => {
    if (
      event.type === EventType.TOURNAMENT &&
      event.tournament &&
      loaderData.currentUser?.role !== Role.ADMIN
    ) {
      return `/tournaments/${event.tournament.id}`
    }
    return `/events/${event.id}`
  }

  const renderAction = (event: EventItem) => {
    if (event.type === EventType.TOURNAMENT) {
      const alreadyEnrolled =
        loaderData.currentUser && (event.participants?.length ?? 0) > 0
      return alreadyEnrolled ? (
        <span className="text-foreground/60 text-sm font-medium">Inscrito</span>
      ) : (
        <Link
          to={
            event.tournament
              ? `/tournaments/${event.tournament.id}`
              : `/events/${event.id}`
          }
          viewTransition
          className="text-primary text-sm font-medium underline-offset-2 hover:underline"
        >
          Ir para tabela e mesas
        </Link>
      )
    }

    if (!loaderData.currentUser) return null
    if (event.status !== EventStatus.ABERTO) return null

    const checkedIn = (event.participants?.length ?? 0) > 0
    if (checkedIn) {
      return (
        <span className="text-foreground/60 text-sm font-medium">
          Participando
        </span>
      )
    }

    return (
      <fetcher.Form method="post" action={`/events/${event.id}/check-in`}>
        <Button styleType="secondary" type="submit" className="text-sm">
          Check-in
        </Button>
      </fetcher.Form>
    )
  }

  return (
    <>
      <BackButtonPortal to="/" />
      <Center>
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4">
              <span className={`${UI_ICON_BADGE} h-14 w-14`}>
                <CalendarIcon className="h-7 w-7" />
              </span>
              <div>
                <h1 className={UI_PAGE_TITLE}>Eventos</h1>
                <p className={`${UI_EYEBROW} mt-1`}>
                  Próximos eventos e torneios
                </p>
              </div>
            </div>
            {loaderData.currentUser?.role === Role.ADMIN && (
              <Link
                to="/events/new"
                viewTransition
                className={`${UI_BUTTON_PRIMARY} shrink-0 hover:no-underline`}
              >
                + Criar evento
              </Link>
            )}
          </header>

          {/* Abertos */}
          <section className="mb-14">
            <div className="mb-5 flex items-baseline justify-between gap-3">
              <h2 className={UI_SECTION_TITLE}>Abertos</h2>
              <p className="text-foreground/60 text-sm">
                {loaderData.openEvents.length}{' '}
                {loaderData.openEvents.length === 1 ? 'evento' : 'eventos'}
              </p>
            </div>
            {loaderData.openEvents.length === 0 ? (
              <div className={`${UI_CARD} px-6 py-12 text-center`}>
                <p className="font-brand text-2xl tracking-wide">
                  Novidades a caminho!
                </p>
                <p className="text-foreground/60 mt-2 text-sm">
                  Nenhum evento ou torneio aberto no momento.
                </p>
              </div>
            ) : (
              <ul
                className={`${UI_CARD} divide-foreground/10 divide-y overflow-hidden`}
              >
                {loaderData.openEvents.map((event) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    href={getEventLink(event)}
                    action={renderAction(event)}
                    showStatus={loaderData.canSeeSecretEvents}
                  />
                ))}
              </ul>
            )}
          </section>

          {/* Encerrados e secretos */}
          <section>
            <div className="mb-5 flex items-baseline justify-between gap-3">
              <h2 className={UI_SECTION_TITLE}>
                {loaderData.canSeeSecretEvents
                  ? 'Encerrados e secretos'
                  : 'Encerrados'}
              </h2>
              <p className="text-foreground/60 text-sm">
                {loaderData.closedEvents.length}{' '}
                {loaderData.closedEvents.length === 1 ? 'evento' : 'eventos'}
              </p>
            </div>
            {loaderData.closedEvents.length === 0 ? (
              <p className="text-foreground/50 py-6 text-center text-sm">
                Nenhum evento encerrado ainda.
              </p>
            ) : (
              <ul
                className={`${UI_CARD} divide-foreground/10 divide-y overflow-hidden`}
              >
                {loaderData.closedEvents.map((event) => (
                  <EventRow
                    key={event.id}
                    event={event}
                    href={getEventLink(event)}
                    action={renderAction(event)}
                    showStatus={loaderData.canSeeSecretEvents}
                    muted
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </Center>
    </>
  )
}

const dayFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  timeZone: 'UTC',
})
const monthFormat = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
  timeZone: 'UTC',
})
const weekdayFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  timeZone: 'UTC',
})
const yearFormat = new Intl.DateTimeFormat('pt-BR', {
  year: 'numeric',
  timeZone: 'UTC',
})

/** Folhinha de calendário com a data do evento (mesmo visual do card da home). */
function DateLeaf({
  date,
  compact,
}: {
  date: Date | string | null
  compact?: boolean
}) {
  const size = compact ? 'w-16 py-2' : 'w-20 py-3'
  if (!date) {
    return (
      <div
        className={`${size} bg-foreground/10 text-foreground/60 flex shrink-0 flex-col items-center justify-center rounded-2xl`}
      >
        <CalendarIcon className="h-6 w-6" />
        <span className="mt-1 text-[0.65rem] font-semibold uppercase">
          Sem data
        </span>
      </div>
    )
  }
  const d = typeof date === 'string' ? new Date(date) : date
  return (
    <div
      className={`${size} bg-primary text-on-primary flex shrink-0 flex-col items-center justify-center rounded-2xl shadow-md`}
    >
      <span className="text-[0.65rem] font-semibold tracking-[0.2em] uppercase opacity-80">
        {monthFormat.format(d).replace('.', '')}
      </span>
      <span
        className={`font-brand leading-none ${compact ? 'text-3xl' : 'text-4xl'}`}
      >
        {dayFormat.format(d)}
      </span>
      <span className="text-[0.65rem] font-medium opacity-80">
        {compact
          ? yearFormat.format(d)
          : weekdayFormat.format(d).replace('.', '')}
      </span>
    </div>
  )
}

const STATUS_LABEL: Record<string, string> = {
  [EventStatus.SECRETO]: 'Secreto',
  [EventStatus.ABERTO]: 'Aberto',
  [EventStatus.ENCERRADO]: 'Encerrado',
  [EventStatus.EM_BREVE]: 'Em breve',
}

const STATUS_CHIP: Record<string, string> = {
  [EventStatus.SECRETO]: 'bg-warning text-on-warning',
  [EventStatus.ABERTO]: 'bg-success text-on-success',
  [EventStatus.ENCERRADO]: 'bg-foreground/15 text-foreground',
  [EventStatus.EM_BREVE]: 'bg-accent text-on-accent',
}

function EventRow({
  event,
  href,
  action,
  showStatus,
  muted = false,
}: {
  event: {
    id: number
    name: string
    date: Date | string | null
    badgeFile: string | null
    status: string
    type: EventType
  }
  href: string
  action: React.ReactNode
  showStatus: boolean
  /** Eventos encerrados: um pouco mais apagados. */
  muted?: boolean
}) {
  return (
    <li
      className={`group hover:bg-foreground/5 relative flex flex-col gap-3 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:gap-5 sm:px-6 ${
        muted ? 'opacity-85' : ''
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {event.badgeFile ? (
          <img
            src={event.badgeFile}
            alt=""
            loading="lazy"
            className="h-16 w-16 shrink-0 object-contain transition-transform group-hover:scale-110 group-hover:rotate-6 sm:h-24 sm:w-24"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-16 w-16 shrink-0 sm:h-24 sm:w-24"
          />
        )}
        <DateLeaf date={event.date} compact />
        <div className="min-w-0 flex-1">
          <Link
            to={href}
            viewTransition
            className="font-brand block text-xl leading-tight tracking-wide break-words after:absolute after:inset-0 sm:text-2xl"
          >
            {event.name}
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className={UI_CHIP}>{EVENT_TYPE_LABEL[event.type]}</span>
            {(showStatus || event.status === EventStatus.EM_BREVE) && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CHIP[event.status] ?? STATUS_CHIP[EventStatus.ABERTO]}`}
              >
                {STATUS_LABEL[event.status] ?? event.status}
              </span>
            )}
            {event.date && (
              <span className="text-foreground/60 text-xs">
                {formatEventDate(event.date)}
              </span>
            )}
          </div>
        </div>
      </div>
      {action && (
        <div className="relative z-10 shrink-0 self-end sm:self-auto">
          {action}
        </div>
      )}
    </li>
  )
}
