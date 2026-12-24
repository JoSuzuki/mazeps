import { Form, Link } from 'react-router'
import {
  ArrowRightIcon,
  DiceIcon,
  PuzzleIcon,
  TrophyIcon,
  UsersIcon,
} from './home-icons'
import { HOME_CARD_CLASS, HOME_GHOST_BUTTON_CLASS } from './home-section'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import type { HomeEnigmaActivity } from '~/lib/enigma-activity.server'
import type { HomeLiveTournament, HomeOpenRoom } from '~/lib/home-data.server'

function LiveDot() {
  return (
    <span className="relative flex h-3 w-3" aria-hidden="true">
      <span className="home-live-ping bg-error absolute inline-flex h-full w-full rounded-full opacity-70" />
      <span className="bg-error relative inline-flex h-3 w-3 rounded-full" />
    </span>
  )
}

/**
 * Card retangular "Acontecendo agora": salas abertas esperando jogador
 * (botão entra direto na sala), torneios com rodada em andamento e quem
 * está jogando enigmas (apelido + número da fase).
 */

/** Quantos jogadores aparecem por enigma antes do "e mais N". */
const MAX_ENIGMA_PLAYERS = 6
export default function HappeningNowCard({
  openRooms,
  liveTournaments,
  enigmaActivity = [],
}: {
  openRooms: HomeOpenRoom[]
  liveTournaments: HomeLiveTournament[]
  enigmaActivity?: HomeEnigmaActivity[]
}) {
  const nothingHappening =
    openRooms.length === 0 &&
    liveTournaments.length === 0 &&
    enigmaActivity.length === 0

  return (
    <div className={`${HOME_CARD_CLASS} p-5 sm:p-6`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <LiveDot />
          <h2 className="font-brand text-2xl tracking-wide sm:text-3xl">
            Acontecendo agora
          </h2>
        </div>
        <Link
          to="/games"
          className="text-on-background/70 hover:text-on-background inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
        >
          Ver todos os jogos
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>

      {nothingHappening ? (
        <div className="border-on-background/20 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-on-background/75 text-sm sm:text-base">
            Nenhuma sala aberta no momento. Que tal abrir uma e chamar alguém
            pra jogar?
          </p>
          <Link to="/games" className={`${HOME_GHOST_BUTTON_CLASS} shrink-0`}>
            <DiceIcon className="h-4 w-4" />
            Criar uma sala
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {openRooms.map((room) => (
            <li
              key={`${room.game}-${room.roomCode}`}
              className="border-on-background/15 bg-background flex min-w-0 items-center gap-3 rounded-2xl border p-3 sm:pl-4"
            >
              <span className="bg-accent text-on-accent flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10">
                <DiceIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {room.gameName}{' '}
                  <span className="text-on-background/50 font-mono text-xs font-normal">
                    #{room.roomCode}
                  </span>
                </p>
                <p className="text-on-background/65 flex min-w-0 items-center gap-1.5 text-xs">
                  <UsersIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="shrink-0 whitespace-nowrap">
                    {room.players}/2 ·
                  </span>
                  <SupporterNameDisplay
                    name={`@${room.creatorNickname}`}
                    isSupporter={room.creatorIsSupporter}
                    className="min-w-0 truncate"
                    nameClassName="truncate"
                  />
                  <span className="hidden shrink-0 sm:inline">esperando</span>
                </p>
              </div>
              <Form method="post" action={room.joinAction} className="shrink-0">
                <input type="hidden" name="roomCode" value={room.roomCode} />
                <button
                  type="submit"
                  className="bg-primary text-on-primary inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition-transform hover:scale-105 active:scale-95 sm:px-4"
                >
                  Entrar
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </button>
              </Form>
            </li>
          ))}
          {liveTournaments.map((tournament) => (
            <li key={`tournament-${tournament.id}`} className="min-w-0">
              <Link
                to={`/tournaments/${tournament.id}`}
                className="border-on-background/15 bg-background hover:border-on-background/40 flex items-center gap-3 rounded-2xl border p-3 pl-4 transition-colors"
              >
                <span className="bg-primary text-on-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                  <TrophyIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {tournament.name}
                  </p>
                  <p className="text-on-background/65 text-xs">
                    Torneio em andamento · {tournament.players} jogadores
                  </p>
                </div>
                <ArrowRightIcon className="h-4 w-4 shrink-0" />
              </Link>
            </li>
          ))}
          {enigmaActivity.map((enigma) => {
            const shown = enigma.players.slice(0, MAX_ENIGMA_PLAYERS)
            const hidden = enigma.players.length - shown.length
            return (
              <li key={`enigma-${enigma.slug}`} className="min-w-0">
                <Link
                  to={`/enigmas/${enigma.slug}`}
                  className="border-on-background/15 bg-background hover:border-on-background/40 flex items-start gap-3 rounded-2xl border p-3 pl-4 transition-colors"
                >
                  <span className="bg-accent text-on-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    <PuzzleIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {enigma.name}
                    </p>
                    <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
                      {shown.map((player) => (
                        <li
                          key={player.nickname}
                          className="text-on-background/65 flex min-w-0 items-center gap-1"
                        >
                          <SupporterNameDisplay
                            name={`@${player.nickname}`}
                            isSupporter={player.isSupporter}
                            className="min-w-0 truncate"
                            nameClassName="truncate"
                          />
                          <span className="text-on-background shrink-0 font-semibold whitespace-nowrap">
                            · fase {player.phaseOrder}
                          </span>
                        </li>
                      ))}
                      {hidden > 0 && (
                        <li className="text-on-background/50">
                          e mais {hidden}
                        </li>
                      )}
                    </ul>
                  </div>
                  <ArrowRightIcon className="mt-3 h-4 w-4 shrink-0" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
