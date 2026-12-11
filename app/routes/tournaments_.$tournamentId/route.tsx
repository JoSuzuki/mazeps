import { useState, type ReactNode } from 'react'
import { Form, redirect, useFetcher } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import Link from '~/components/link/link.component'
import LinkButton from '~/components/link-button/link-button.component'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import type { MatchResult } from '~/generated/prisma/client'
import { Role, TournamentStatus } from '~/generated/prisma/enums'
import { canUserSelfEnrollInTournament } from '~/lib/tournament-enrollment'
import type { Unpacked } from '~/lib/type-helpers'

const STATUS_LABELS: Record<TournamentStatus, string> = {
  [TournamentStatus.REGISTRATION_OPEN]: 'Inscrições abertas',
  [TournamentStatus.OPEN_ROUND]: 'Rodada em andamento',
  [TournamentStatus.FINISHED_ROUND]: 'Rodada finalizada',
  [TournamentStatus.TOURNAMENT_FINISHED]: 'Torneio encerrado',
}

const PODIUM_LABELS: Record<number, string> = {
  1: '1º Lugar',
  2: '2º Lugar',
  3: '3º Lugar',
}

const STATUS_STYLES: Record<TournamentStatus, string> = {
  [TournamentStatus.REGISTRATION_OPEN]:
    'bg-success/15 text-success border-success/30',
  [TournamentStatus.OPEN_ROUND]: 'bg-primary/15 text-primary border-primary/30',
  [TournamentStatus.FINISHED_ROUND]:
    'bg-warning/15 text-warning border-warning/30',
  [TournamentStatus.TOURNAMENT_FINISHED]:
    'bg-foreground/5 text-foreground/70 border-foreground/15',
}

type MatchWithPlayers = Unpacked<
  Route.ComponentProps['loaderData']['tournamentMatches']
>

type PlayerWithUser = Unpacked<
  Route.ComponentProps['loaderData']['tournament']['players']
>

interface TournamentPoints {
  [key: number | string]: number
}

interface OpponentsWeights {
  [key: number | string]: { [key: number | string]: number }
}

function calculateTotalPoints(
  tournamentPlayersIds: number[],
  tournamentMatchResults: MatchResult[],
): TournamentPoints {
  const totalPoints = Object.fromEntries(
    tournamentPlayersIds.map((playerId) => [playerId, 0]),
  )

  tournamentMatchResults.forEach((matchResult) => {
    totalPoints[matchResult.playerId] += matchResult.points
  })

  return totalPoints
}

function calculateOpponentsWeights(
  tournamentMatches: MatchWithPlayers[],
  tournamentPlayersIds: number[],
): OpponentsWeights {
  const opponentsWeights = Object.fromEntries(
    tournamentPlayersIds.map((playerId) => [
      playerId,
      Object.fromEntries(
        tournamentPlayersIds.map((opponentId) => [opponentId, 0]),
      ),
    ]),
  )

  tournamentMatches.forEach((match) => {
    match.players.forEach((player) => {
      match.players.forEach((opponent) => {
        if (player.id != opponent.id) {
          opponentsWeights[player.id][opponent.id] += 1
        }
      })
    })
  })

  return opponentsWeights
}

function calculateTieBreaker(
  points: TournamentPoints,
  opponentsWeights: OpponentsWeights,
  tournamentPlayersIds: number[],
): TournamentPoints {
  const totalTieBreakers = Object.fromEntries(
    tournamentPlayersIds.map((playerId) => [playerId, 0]),
  )
  tournamentPlayersIds.forEach((playerId) => {
    let denominator = 0.0
    let numerator = 0.0
    let opponents = opponentsWeights[playerId]

    tournamentPlayersIds.forEach((opponentId) => {
      denominator += opponents[opponentId]
      numerator += opponents[opponentId] * points[opponentId]
    })

    totalTieBreakers[playerId] = numerator / denominator
  })

  return totalTieBreakers
}

function calculateRankWithTieBreakers(
  tournamentPlayersIds: number[],
  tournamentPoints: TournamentPoints,
  tournamentFirstTieBreaker: TournamentPoints,
  tournamentSecondTieBreaker: TournamentPoints,
): number[] {
  return tournamentPlayersIds.sort(function (a, b) {
    if (tournamentPoints[a] > tournamentPoints[b]) {
      return -1
    } else if (tournamentPoints[a] < tournamentPoints[b]) {
      return 1
    } else {
      if (tournamentFirstTieBreaker[a] > tournamentFirstTieBreaker[b]) {
        return -1
      } else if (tournamentFirstTieBreaker[a] < tournamentFirstTieBreaker[b]) {
        return 1
      } else {
        if (tournamentSecondTieBreaker[a] > tournamentSecondTieBreaker[b]) {
          return -1
        } else if (
          tournamentSecondTieBreaker[a] < tournamentSecondTieBreaker[b]
        ) {
          return 1
        } else {
          return 0
        }
      }
    }
  })
}

function calculateRank(
  tournamentMatchResults: MatchResult[],
  tournamentPlayersIds: number[],
  tournamentMatches: MatchWithPlayers[],
  tournamentPlayers: PlayerWithUser[],
) {
  const totalPoints = calculateTotalPoints(
    tournamentPlayersIds,
    tournamentMatchResults,
  )

  const opponentsWeights = calculateOpponentsWeights(
    tournamentMatches,
    tournamentPlayersIds,
  )

  const firstTieBreaker = calculateTieBreaker(
    totalPoints,
    opponentsWeights,
    tournamentPlayersIds,
  )

  const secondTieBreaker = calculateTieBreaker(
    firstTieBreaker,
    opponentsWeights,
    tournamentPlayersIds,
  )

  const rank = calculateRankWithTieBreakers(
    tournamentPlayersIds,
    totalPoints,
    firstTieBreaker,
    secondTieBreaker,
  )

  const tournamentPlayersById = Object.fromEntries(
    tournamentPlayers.map((tournamentPlayer) => [
      tournamentPlayer.id,
      tournamentPlayer,
    ]),
  )

  return rank.map((playerId, index) => ({
    id: playerId,
    position: index + 1,
    player: tournamentPlayersById[playerId],
    points: totalPoints[playerId],
    firstTieBreaker: firstTieBreaker[playerId],
    secondTieBreaker: secondTieBreaker[playerId],
  }))
}

export async function loader({ context, params }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')

  let [tournament, currentTournamentPlayer] = await Promise.all([
    context.prisma.tournament.findUniqueOrThrow({
      where: { id: Number(params.tournamentId) },
      include: {
        event: {
          select: {
            id: true,
            status: true,
            name: true,
            badgeFile: true,
            participants: {
              select: { userId: true, tournamentPlace: true },
            },
          },
        },
        players: {
          include: {
            user: { select: { id: true, nickname: true, isSupporter: true } },
          },
        },
        rounds: {
          include: {
            matches: {
              include: {
                players: {
                  include: {
                    user: { select: { nickname: true, isSupporter: true } },
                  },
                },
                matchResults: true,
              },
            },
          },
        },
      },
    }),
    context.currentUser &&
      context.prisma.tournamentPlayer.findFirst({
        where: {
          userId: context.currentUser.id,
          tournamentId: Number(params.tournamentId),
        },
        include: { user: { select: { nickname: true, isSupporter: true } } },
      }),
  ])

  let tournamentMatchResults = await context.prisma.matchResult.findMany({
    where: {
      playerId: {
        in: tournament.players.map((player) => player.id),
      },
    },
  })

  type Matches = Unpacked<typeof tournament.rounds>['matches']
  let tournamentMatches: Matches = []

  tournament.rounds.forEach((round) =>
    round.matches.forEach((match) => tournamentMatches.push(match)),
  )

  let isAdmin = context.currentUser.role == Role.ADMIN

  return {
    tournament,
    currentTournamentPlayer,
    isAdmin,
    currentUserRole: context.currentUser.role,
    tournamentMatchResults,
    tournamentMatches,
  }
}

export default function Route({ loaderData, params }: Route.ComponentProps) {
  const fetcher = useFetcher()
  const [showEndTournamentConfirm, setShowEndTournamentConfirm] =
    useState(false)

  let lastRound = loaderData.tournament.rounds.sort(
    (a, b) => b.roundNumber - a.roundNumber,
  )[0]

  let tournamentPlayersIds = loaderData.tournament.players.map(
    (player) => player.id,
  )

  let rankData = calculateRank(
    loaderData.tournamentMatchResults,
    tournamentPlayersIds,
    loaderData.tournamentMatches,
    loaderData.tournament.players,
  )

  const event = loaderData.tournament.event

  const podiumByUserId: Record<number, number> = Object.fromEntries(
    (event?.participants ?? [])
      .filter(
        (p) =>
          p.tournamentPlace != null &&
          p.tournamentPlace >= 1 &&
          p.tournamentPlace <= 3,
      )
      .map((p) => [p.userId, p.tournamentPlace!]),
  )

  let headerEnrollmentAction: ReactNode = null
  if (loaderData.currentTournamentPlayer) {
    headerEnrollmentAction = (
      <LinkButton
        styleType="secondary"
        to={`/tournaments/${params.tournamentId}/tournament-players/${loaderData.currentTournamentPlayer.id}`}
        viewTransition
      >
        Ver minha inscrição
      </LinkButton>
    )
  } else if (
    canUserSelfEnrollInTournament({
      role: loaderData.currentUserRole,
      tournamentStatus: loaderData.tournament.status,
      eventStatus: event?.status,
    })
  ) {
    headerEnrollmentAction = (
      <fetcher.Form
        method="post"
        action={`/tournaments/${params.tournamentId}/tournament-players/new`}
      >
        <Button type="submit">Inscrever-se</Button>
      </fetcher.Form>
    )
  }

  return (
    <>
      <BackButtonPortal to="/tournaments" />
      <Center>
        <div className="mx-auto max-w-2xl px-6 py-10">
          {/* Header: badge + nome + status + ações */}
          <header className="mb-10 flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-8">
            {event?.badgeFile && (
              <img
                src={event.badgeFile}
                alt={`Badge de ${loaderData.tournament.name}`}
                className="border-foreground/10 h-32 w-32 shrink-0 rounded-2xl border object-contain shadow-md"
              />
            )}
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h1
                className="font-brand text-3xl tracking-wide"
                style={{
                  viewTransitionName: `tournament-title-${params.tournamentId}`,
                }}
              >
                {loaderData.tournament.name}
              </h1>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <span
                  className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                    STATUS_STYLES[loaderData.tournament.status] ??
                    STATUS_STYLES[TournamentStatus.REGISTRATION_OPEN]
                  }`}
                >
                  {STATUS_LABELS[loaderData.tournament.status] ??
                    loaderData.tournament.status}
                </span>
                <span className="border-foreground/20 bg-foreground/5 rounded-full border px-4 py-1.5 text-sm font-medium tracking-wider uppercase">
                  Torneio
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                {event && loaderData.isAdmin && (
                  <LinkButton
                    styleType="secondary"
                    to={`/events/${event.id}`}
                    viewTransition
                  >
                    Ver evento
                  </LinkButton>
                )}
                {headerEnrollmentAction}
              </div>
            </div>
          </header>

          {/* Inscritos (registro aberto) */}
          {loaderData.tournament.status ===
            TournamentStatus.REGISTRATION_OPEN && (
            <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Inscritos ({loaderData.tournament.players.length})
              </h2>
              {loaderData.tournament.players.length === 0 ? (
                <p className="text-foreground/50">Nenhum inscrito ainda.</p>
              ) : (
                <ol className="space-y-2">
                  {loaderData.tournament.players.map((player, index) => (
                    <li key={player.id}>
                      <Link
                        viewTransition
                        to={`/tournaments/${params.tournamentId}/tournament-players/${player.id}`}
                        className={`hover:bg-foreground/5 flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
                          loaderData.currentTournamentPlayer?.id === player.id
                            ? 'bg-primary/10 ring-primary/30 ring-1'
                            : ''
                        }`}
                        style={{
                          viewTransitionName: `tournament-player-${player.id}`,
                        }}
                      >
                        <span className="text-foreground/50 w-6 text-sm font-medium">
                          {index + 1}.
                        </span>
                        <span className="font-medium">
                          <SupporterNameDisplay
                            name={player.user.nickname}
                            isSupporter={player.user.isSupporter}
                            nameClassName="font-medium"
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              {loaderData.isAdmin && (
                <fetcher.Form
                  method="post"
                  action={`/tournaments/${params.tournamentId}/launch-round`}
                  className="mt-6"
                >
                  <Button type="submit">Lançar rodada</Button>
                </fetcher.Form>
              )}
            </section>
          )}

          {/* Classificação (rodadas em andamento ou finalizadas) */}
          {loaderData.tournament.status !==
            TournamentStatus.REGISTRATION_OPEN && (
            <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
              <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                Classificação
              </h2>
              {rankData.length === 0 ? (
                <p className="text-foreground/50">Sem classificação ainda.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-foreground/10 border-b">
                        <th className="text-foreground/60 pr-4 pb-3 text-left text-xs font-semibold tracking-wider uppercase">
                          #
                        </th>
                        <th className="text-foreground/60 pr-4 pb-3 text-left text-xs font-semibold tracking-wider uppercase">
                          Jogador
                        </th>
                        <th className="text-foreground/60 pr-4 pb-3 text-right text-xs font-semibold tracking-wider uppercase">
                          Pts
                        </th>
                        <th className="text-foreground/60 pr-4 pb-3 text-right text-xs font-semibold tracking-wider uppercase">
                          SoS
                        </th>
                        <th className="text-foreground/60 pb-3 text-right text-xs font-semibold tracking-wider uppercase">
                          SSoS
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rankData.map((rank) => (
                        <tr
                          key={rank.id}
                          className={`border-foreground/5 border-b last:border-0 ${
                            loaderData.currentTournamentPlayer?.id === rank.id
                              ? 'bg-primary/5'
                              : ''
                          }`}
                        >
                          <td className="text-foreground/70 py-3 pr-4 font-medium">
                            {rank.position}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/tournaments/${params.tournamentId}/tournament-players/${rank.id}`}
                                viewTransition
                                className="font-medium hover:underline"
                                style={{
                                  viewTransitionName: `tournament-player-${rank.id}`,
                                }}
                              >
                                <SupporterNameDisplay
                                  name={rank.player.user.nickname}
                                  isSupporter={rank.player.user.isSupporter}
                                  nameClassName="font-medium hover:underline"
                                />
                              </Link>
                              {podiumByUserId[rank.player.userId] != null && (
                                <span
                                  className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[0.65rem] font-bold tracking-wide uppercase ${
                                    podiumByUserId[rank.player.userId] === 1
                                      ? 'border-gold bg-gold text-ink'
                                      : podiumByUserId[rank.player.userId] === 2
                                        ? 'border-silver bg-silver text-ink'
                                        : 'border-bronze bg-bronze text-ink'
                                  }`}
                                >
                                  {
                                    PODIUM_LABELS[
                                      podiumByUserId[rank.player.userId]
                                    ]
                                  }
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-right font-semibold">
                            {rank.points}
                          </td>
                          <td className="text-foreground/80 py-3 pr-4 text-right">
                            {rank.firstTieBreaker.toFixed(3)}
                          </td>
                          <td className="text-foreground/80 py-3 text-right">
                            {rank.secondTieBreaker.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {loaderData.isAdmin &&
                loaderData.tournament.status ===
                  TournamentStatus.FINISHED_ROUND && (
                  <fetcher.Form
                    method="post"
                    action={`/tournaments/${params.tournamentId}/launch-round`}
                    className="mt-6"
                  >
                    <Button type="submit">Lançar próxima rodada</Button>
                  </fetcher.Form>
                )}
            </section>
          )}

          {/* Round ativo */}
          {loaderData.tournament.status === TournamentStatus.OPEN_ROUND &&
            lastRound && (
              <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-6 shadow-sm">
                <h2 className="text-foreground/60 mb-4 text-xs font-semibold tracking-[0.2em] uppercase">
                  Rodada {lastRound.roundNumber} — Partidas
                </h2>
                <div className="space-y-4">
                  {lastRound.matches.map((match, index) => (
                    <Link
                      key={match.id}
                      viewTransition
                      to={`/tournaments/${params.tournamentId}/matches/${match.id}`}
                      className="border-foreground/10 bg-background/40 hover:border-foreground/20 hover:bg-foreground/5 block rounded-xl border p-4 transition-colors"
                      style={{ viewTransitionName: `match-${match.id}` }}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-medium">
                          Mesa {index + 1} — Partida {match.id}
                        </span>
                        <span className="text-foreground/50">→</span>
                      </div>
                      <ul className="text-foreground/80 space-y-1 text-sm">
                        {match.players.map((player) => (
                          <li key={player.id} className="flex justify-between">
                            <span>
                              <SupporterNameDisplay
                                name={player.user.nickname}
                                isSupporter={player.user.isSupporter}
                              />
                            </span>
                            <span className="font-medium">
                              {match.matchResults.find(
                                (matchResult) =>
                                  matchResult.playerId === player.id,
                              )?.points ?? 0}{' '}
                              pts
                            </span>
                          </li>
                        ))}
                      </ul>
                    </Link>
                  ))}
                </div>
                {loaderData.isAdmin && (
                  <fetcher.Form
                    method="post"
                    action={`/tournaments/${params.tournamentId}/end-round`}
                    className="mt-6"
                  >
                    <input
                      type="hidden"
                      name="lastRoundId"
                      defaultValue={lastRound.id}
                    />
                    <Button type="submit">Encerrar rodada</Button>
                    {fetcher.data && (
                      <p className="text-error mt-2 text-sm">
                        {(fetcher.data as { error?: string })?.error}
                      </p>
                    )}
                  </fetcher.Form>
                )}
              </section>
            )}

          {/* Encerrar torneio (apenas ADMIN) */}
          {loaderData.isAdmin &&
            loaderData.tournament.status !==
              TournamentStatus.TOURNAMENT_FINISHED && (
              <section className="border-error/30 bg-error/10 mt-12 rounded-2xl border p-6">
                <h2 className="text-error mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
                  Encerrar torneio
                </h2>
                <p className="text-error/90 mb-4 text-sm">
                  Ao encerrar o torneio, não será possível lançar novas rodadas
                  nem alterar resultados. Esta ação é irreversível.
                </p>
                <Button
                  type="button"
                  onClick={() => setShowEndTournamentConfirm(true)}
                  className="bg-error/15 text-error hover:bg-error/20"
                >
                  Encerrar torneio
                </Button>
              </section>
            )}

          {/* Modal de confirmação encerrar torneio */}
          {showEndTournamentConfirm && (
            <div
              className="bg-background/80 fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setShowEndTournamentConfirm(false)}
            >
              <div
                className="border-foreground/10 bg-background max-w-md rounded-2xl border p-6 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-brand text-xl">Encerrar torneio?</h3>
                <p className="text-foreground/80 mt-3">
                  Tem certeza que deseja encerrar{' '}
                  <strong>{loaderData.tournament.name}</strong>? Não será
                  possível lançar novas rodadas ou alterar resultados.
                </p>
                <div className="mt-6 flex gap-3">
                  <Button
                    type="button"
                    styleType="secondary"
                    onClick={() => setShowEndTournamentConfirm(false)}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Form
                    method="post"
                    action={`/tournaments/${params.tournamentId}/end-tournament`}
                    className="flex-1"
                    onSubmit={() => setShowEndTournamentConfirm(false)}
                  >
                    <Button
                      type="submit"
                      className="bg-error text-on-error hover:bg-error/90 w-full"
                    >
                      Sim, encerrar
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
