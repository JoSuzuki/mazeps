import type { PrismaClient } from '~/generated/prisma/client'
import {
  DuoRegnaRoomStatus,
  EventStatus,
  SantoriniRoomStatus,
  TournamentStatus,
} from '~/generated/prisma/enums'
import { countPublicPlayablePhases } from '~/lib/enigma-public-phases.server'
import { expireIdleRooms } from '~/lib/idle-rooms.server'

/** Fuso usado para "hoje" e para a contagem regressiva dos eventos. */
const HOME_TIME_ZONE = 'America/Sao_Paulo'

const MAX_UPCOMING_EVENTS = 6
const MAX_OPEN_ROOMS = 6
const MAX_SUPPORTERS = 60

/** YYYY-MM-DD de hoje no fuso de São Paulo (datas de evento são date-only em UTC). */
function todayKeyInHomeTimeZone(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: HOME_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

function daysBetweenKeys(fromKey: string, toKey: string): number {
  const from = Date.parse(fromKey + 'T00:00:00Z')
  const to = Date.parse(toKey + 'T00:00:00Z')
  return Math.round((to - from) / 86_400_000)
}

function normalizeName(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
}

export type HomeOpenRoom = {
  game: 'santorini' | 'duo-regna'
  gameName: string
  roomCode: string
  creatorNickname: string
  creatorIsSupporter: boolean
  players: number
  /** Rota com `action` que faz o jogador entrar na sala (POST com roomCode). */
  joinAction: string
}

export type HomeLiveTournament = {
  id: number
  name: string
  players: number
}

export type HomeUpcomingEvent = {
  id: number
  name: string
  description: string | null
  /** Imagem da badge do evento (mesma da página do evento). */
  badgeFile: string | null
  /** ISO da data (date-only em UTC). */
  date: string
  isTournament: boolean
  registrationOpen: boolean
  /** Divulgado, mas ainda sem check-in */
  comingSoon: boolean
  daysUntil: number
}

export type HomeFeaturedEnigma = {
  name: string
  slug: string
  cardSymbol: string
  totalPublished: number
}

export async function loadHomeData(prisma: PrismaClient) {
  await expireIdleRooms(prisma)
  const todayKey = todayKeyInHomeTimeZone()
  const todayStart = new Date(todayKey + 'T00:00:00.000Z')

  const [
    santoriniRooms,
    duoRegnaRooms,
    liveTournaments,
    upcomingEvents,
    enigmas,
    supporters,
  ] = await Promise.all([
    prisma.santoriniRoom.findMany({
      where: { status: SantoriniRoomStatus.WAITING },
      orderBy: { id: 'desc' },
      take: MAX_OPEN_ROOMS,
      select: {
        roomCode: true,
        creator: { select: { nickname: true, isSupporter: true } },
        _count: { select: { players: true } },
      },
    }),
    prisma.duoRegnaRoom.findMany({
      where: { status: DuoRegnaRoomStatus.WAITING },
      orderBy: { id: 'desc' },
      take: MAX_OPEN_ROOMS,
      select: {
        roomCode: true,
        creator: { select: { nickname: true, isSupporter: true } },
        _count: { select: { players: true } },
      },
    }),
    prisma.tournament.findMany({
      where: {
        status: {
          in: [TournamentStatus.OPEN_ROUND, TournamentStatus.FINISHED_ROUND],
        },
        OR: [
          { event: { is: null } },
          { event: { is: { status: { not: EventStatus.SECRETO } } } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 3,
      select: { id: true, name: true, _count: { select: { players: true } } },
    }),
    prisma.event.findMany({
      where: {
        status: { not: EventStatus.SECRETO },
        date: { gte: todayStart },
      },
      orderBy: { date: 'asc' },
      take: MAX_UPCOMING_EVENTS,
      select: {
        id: true,
        name: true,
        description: true,
        date: true,
        status: true,
        tournamentId: true,
        badgeFile: true,
      },
    }),
    prisma.enigma.findMany({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        cardSymbol: true,
        published: true,
        publicPhaseOrderFrom: true,
        publicPhaseOrderTo: true,
        phases: { select: { order: true } },
      },
    }),
    prisma.user.findMany({
      where: { isSupporter: true },
      orderBy: { createdAt: 'asc' },
      take: MAX_SUPPORTERS,
      select: { nickname: true },
    }),
  ])

  const openRooms: HomeOpenRoom[] = [
    ...santoriniRooms
      .filter((room) => room._count.players < 2)
      .map((room) => ({
        game: 'santorini' as const,
        gameName: 'Santorini',
        roomCode: room.roomCode,
        creatorNickname: room.creator.nickname,
        creatorIsSupporter: room.creator.isSupporter,
        players: room._count.players,
        joinAction: '/games/santorini/rooms/index',
      })),
    ...duoRegnaRooms
      .filter((room) => room._count.players < 2)
      .map((room) => ({
        game: 'duo-regna' as const,
        gameName: 'Duo Regna',
        roomCode: room.roomCode,
        creatorNickname: room.creator.nickname,
        creatorIsSupporter: room.creator.isSupporter,
        players: room._count.players,
        joinAction: '/games/duo-regna/rooms/index',
      })),
  ]

  const events: HomeUpcomingEvent[] = upcomingEvents
    .filter((event): event is typeof event & { date: Date } => !!event.date)
    .map((event) => {
      const dateKey = event.date.toISOString().slice(0, 10)
      return {
        id: event.id,
        name: event.name,
        description: event.description,
        badgeFile: event.badgeFile,
        date: event.date.toISOString(),
        isTournament: event.tournamentId !== null,
        registrationOpen: event.status === EventStatus.ABERTO,
        comingSoon: event.status === EventStatus.EM_BREVE,
        daysUntil: daysBetweenKeys(todayKey, dateKey),
      }
    })

  const playableEnigmas = enigmas.filter(
    (enigma) =>
      countPublicPlayablePhases(
        enigma,
        enigma.phases.map((phase) => phase.order),
      ) > 0,
  )

  let featuredEnigma: HomeFeaturedEnigma | null = null
  if (playableEnigmas.length > 0) {
    // "Um Novo Caminho" em destaque se estiver publicado; senão, o mais recente.
    const featured =
      playableEnigmas.find(
        (enigma) => normalizeName(enigma.name) === 'um novo caminho',
      ) ?? playableEnigmas[0]

    featuredEnigma = {
      name: featured.name,
      slug: featured.slug,
      cardSymbol: featured.cardSymbol,
      totalPublished: playableEnigmas.length,
    }
  }

  return {
    openRooms,
    liveTournaments: liveTournaments.map(
      (tournament): HomeLiveTournament => ({
        id: tournament.id,
        name: tournament.name,
        players: tournament._count.players,
      }),
    ),
    upcomingEvents: events,
    featuredEnigma,
    supporters: supporters.map((supporter) => supporter.nickname),
  }
}
