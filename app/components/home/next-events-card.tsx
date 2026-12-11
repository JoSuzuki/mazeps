import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRightIcon,
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InstagramIcon,
  TrophyIcon,
} from './home-icons'
import {
  HOME_CARD_CLASS,
  HOME_GHOST_BUTTON_CLASS,
  HOME_PILL_BUTTON_CLASS,
} from './home-section'
import PreCheckInButton from '~/components/events/pre-check-in-button'
import type { HomeUpcomingEvent } from '~/lib/home-data.server'

const AUTO_ADVANCE_MS = 8000
const INSTAGRAM_URL = 'https://www.instagram.com/mazeps.br/'

// Datas de evento são date-only gravadas em UTC: formatar sempre em UTC.
const dayFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  timeZone: 'UTC',
})
const monthFormat = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
  timeZone: 'UTC',
})
const weekdayFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  timeZone: 'UTC',
})
const longFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function countdownLabel(daysUntil: number): string {
  if (daysUntil <= 0) return 'É hoje!'
  if (daysUntil === 1) return 'É amanhã!'
  return `Faltam ${daysUntil} dias`
}

function EventSlide({
  event,
  isLoggedIn,
  preCheckedIn,
}: {
  event: HomeUpcomingEvent
  isLoggedIn: boolean
  preCheckedIn: boolean
}) {
  const date = new Date(event.date)
  const month = monthFormat.format(date).replace('.', '')

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch sm:gap-7">
      {/* Bloco da data, estilo folhinha (no celular, com a badge ao lado) */}
      <div className="flex gap-3 sm:contents">
        <div className="bg-primary text-on-primary flex min-w-0 flex-1 shrink-0 flex-row items-center justify-center gap-4 rounded-2xl px-5 py-4 shadow-md sm:w-36 sm:flex-none sm:flex-col sm:gap-0 sm:py-5">
          <span className="text-xs font-semibold tracking-[0.25em] uppercase opacity-80">
            {month}
          </span>
          <span className="font-brand text-5xl leading-none sm:my-1 sm:text-6xl">
            {dayFormat.format(date)}
          </span>
          <span className="text-xs font-medium capitalize opacity-80">
            {weekdayFormat.format(date)}
          </span>
        </div>
        {event.badgeFile && (
          <img
            src={event.badgeFile}
            alt={`Badge de ${event.name}`}
            width={88}
            height={88}
            loading="lazy"
            className="border-on-background/10 bg-surface h-[5.5rem] w-[5.5rem] shrink-0 rounded-2xl border object-contain shadow-md sm:hidden"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="bg-accent text-on-accent rounded-full px-3 py-1 text-xs font-bold">
            {countdownLabel(event.daysUntil)}
          </span>
          {event.isTournament && (
            <span className="border-on-background/25 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium">
              <TrophyIcon className="h-3.5 w-3.5" />
              Torneio
            </span>
          )}
          <span className="text-on-background/60 text-xs">
            {event.comingSoon
              ? 'Check-in abre em breve'
              : event.registrationOpen
                ? 'Inscrições abertas'
                : 'Inscrições encerradas'}
          </span>
        </div>
        <h3 className="font-brand text-3xl leading-tight tracking-wide break-words sm:text-4xl">
          {event.name}
        </h3>
        <p className="text-on-background/60 mt-1 text-sm">
          {longFormat.format(date)}
        </p>
        {event.description && (
          <p className="text-on-background/80 mt-3 line-clamp-3 text-sm leading-relaxed whitespace-pre-line sm:text-base">
            {event.description}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-auto sm:pt-4">
          {event.comingSoon && (
            <PreCheckInButton
              eventId={event.id}
              isLoggedIn={isLoggedIn}
              done={preCheckedIn}
              compact
            />
          )}
          <Link to={`/events/${event.id}`} className={HOME_PILL_BUTTON_CLASS}>
            {event.registrationOpen ? 'Quero participar' : 'Ver detalhes'}
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Badge do evento: coluna própria no computador */}
      {event.badgeFile && (
        <div className="hidden shrink-0 items-center sm:flex">
          <img
            src={event.badgeFile}
            alt={`Badge de ${event.name}`}
            width={160}
            height={160}
            loading="lazy"
            className="border-on-background/10 h-36 w-36 rounded-3xl border object-contain shadow-lg lg:h-40 lg:w-40"
          />
        </div>
      )}
    </div>
  )
}

/**
 * Card grande "Próximo evento": mostra um evento por vez, com setas e bolinhas
 * para passar para os seguintes. Troca sozinho a cada 8s (pausa com o mouse em cima).
 */
export default function NextEventsCard({
  events,
  isLoggedIn = false,
  preCheckedInEventIds = [],
}: {
  events: HomeUpcomingEvent[]
  isLoggedIn?: boolean
  preCheckedInEventIds?: number[]
}) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = events.length
  const current = events[Math.min(index, count - 1)]

  useEffect(() => {
    if (count < 2 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % count),
      AUTO_ADVANCE_MS,
    )
    return () => window.clearInterval(timer)
  }, [count, paused])

  const go = (delta: number) =>
    setIndex((value) => (value + delta + count) % count)

  return (
    <div
      className={`${HOME_CARD_CLASS} border-primary/60 ring-primary/20 relative overflow-hidden p-5 ring-4 sm:p-8`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Brilho decorativo */}
      <div
        aria-hidden="true"
        className="bg-accent/25 pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl"
      />

      <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="bg-primary text-on-primary flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm">
            <CalendarIcon className="h-5 w-5" />
          </span>
          <h2 className="font-brand text-2xl tracking-wide sm:text-3xl">
            {count > 1 ? 'Próximos eventos' : 'Próximo evento'}
          </h2>
        </div>
        {count > 1 && (
          <div className="flex items-center gap-2">
            <span
              className="text-on-background/60 mr-1 text-xs tabular-nums"
              aria-live="polite"
            >
              {index + 1} de {count}
            </span>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Evento anterior"
              className="border-on-background/25 hover:bg-on-background/10 flex h-9 w-9 items-center justify-center rounded-full border transition-colors"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Próximo evento"
              className="border-on-background/25 hover:bg-on-background/10 flex h-9 w-9 items-center justify-center rounded-full border transition-colors"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        {current ? (
          <div key={current.id} className="home-slide-in">
            <EventSlide
              event={current}
              isLoggedIn={isLoggedIn}
              preCheckedIn={preCheckedInEventIds.includes(current.id)}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="font-brand text-2xl tracking-wide">
              Novidades a caminho!
            </p>
            <p className="text-on-background/70 max-w-md text-sm">
              Ainda não temos data marcada para o próximo encontro. Siga a gente
              no Instagram para saber primeiro.
            </p>
          </div>
        )}
      </div>

      {count > 1 && (
        <div className="relative mt-6 flex justify-center gap-2">
          {events.map((event, i) => (
            <button
              key={event.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Ver ${event.name}`}
              aria-current={i === index}
              className={`h-2.5 rounded-full transition-all ${
                i === index
                  ? 'bg-primary w-7'
                  : 'bg-on-background/25 hover:bg-on-background/45 w-2.5'
              }`}
            />
          ))}
        </div>
      )}

      <div className="border-on-background/10 relative mt-6 flex flex-col items-center justify-between gap-3 border-t pt-5 text-center sm:flex-row sm:text-left">
        <p className="text-on-background/75 text-sm">
          Nos acompanhe e fique por dentro dos nossos próximos eventos.
        </p>
        <div className="flex shrink-0 flex-wrap justify-center gap-2">
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={HOME_GHOST_BUTTON_CLASS}
          >
            <InstagramIcon className="h-4 w-4" />
            Seguir no Instagram
          </a>
          <Link to="/events" className={HOME_GHOST_BUTTON_CLASS}>
            Todos os eventos
          </Link>
        </div>
      </div>
    </div>
  )
}
