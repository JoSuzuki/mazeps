import { Link } from 'react-router'
import type { Route } from './+types/route'
import BoardTimeline from '~/components/about/board-timeline'
import type { TimelineStop } from '~/components/about/board-timeline'
import FlamingoEasterEgg from '~/components/about/flamingo-easter-egg'
import TeamCard from '~/components/about/team-card'
import type { TeamMember } from '~/components/about/team-card'
import { CalendarIcon } from '~/components/home/home-icons'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
  UI_ICON_BADGE,
  UI_SECTION_TITLE,
} from '~/components/ui/ui-styles'
import { EventStatus } from '~/generated/prisma/enums'

export function meta() {
  return [{ title: 'Sobre | Mazeps' }]
}

export async function loader({ context }: Route.LoaderArgs) {
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const nextEvent = await context.prisma.event
    .findFirst({
      where: { status: { not: EventStatus.SECRETO }, date: { gte: today } },
      orderBy: { date: 'asc' },
      select: { id: true, name: true, date: true },
    })
    .catch(() => null)
  return { nextEvent }
}

const HISTORY: TimelineStop[] = [
  {
    label: '2020',
    title: 'Três amigos e um labirinto',
    paragraphs: [
      'Seja no tabuleiro, no TCG ou no RPG de mesa, a gente sempre soube: se divertir é a melhor forma de conectar as pessoas! O MAZEPS é o resultado da mistura de um sonho e de três amigos apaixonados por tudo que envolve regras, estratégia e competição, cada um com seu tantinho a adicionar.',
      'Começamos propondo a visita ao nosso Labirinto para desvendar mistérios em um site de enigmas e logo percebemos que queríamos expandir algumas de nossas ideias.',
    ],
  },
  {
    label: '2023',
    title: 'Nasce a CMBG',
    paragraphs: [
      'O que era um hobby se transformou em missão em 2023 e criamos a CMBG, nosso campeonato de Board Games para ajudar as pessoas a conhecerem mais jogos, lembrar de se divertir e provar que a atmosfera competitiva tem um valor insubstituível.',
    ],
  },
  {
    label: 'Hoje',
    title: 'Um conjunto de experiências',
    paragraphs: [
      'Organizamos campeonatos, criamos comunidades e hoje queremos ser um conjunto de experiências: podcasts, conteúdo digital, eventos imersivos de RPG e noites de quiz que tiram todo mundo da rotina.',
    ],
  },
  {
    label: 'Nosso objetivo',
    title: 'Diversão sem prazo de validade',
    finish: true,
    paragraphs: [
      'Nosso objetivo é simples: ser um lembrete diário de que o que você gostava quando era criança não precisa ficar para trás e que pra se divertir ninguém precisa estar conectado nem em outro plano.',
    ],
  },
]

/*
 * EQUIPE — classes, atributos (1 a 20) e habilidades são RASCUNHOS para discutir.
 */
const TEAM: TeamMember[] = [
  {
    name: 'Pietro Coelho',
    nickname: 'Bepis',
    role: 'CEM — Chief Executive Meeple',
    photo: '/team/pietro-coelho.jpeg',
    rpgClass: 'Paladino Fundador',
    attributes: {
      forca: 16,
      destreza: 7,
      constituicao: 19,
      inteligencia: 13,
      sabedoria: 14,
      carisma: 13,
    },
  },
  {
    name: 'Ivan Cassane',
    nickname: 'Maze',
    role: 'CCM — Chief Creative Meeple',
    photo: '/team/ivan-cassane.png',
    rpgClass: 'Bardo Criativo',
    attributes: {
      forca: 18,
      destreza: 11,
      constituicao: 10,
      inteligencia: 11,
      sabedoria: 16,
      carisma: 13,
    },
  },
  {
    name: 'Thiago Fonseca',
    nickname: 'Selton',
    role: 'CFM — Chief Financial Meeple',
    photo: '/team/thiago-fonseca.jpeg',
    rpgClass: 'Mago das Moedas',
    attributes: {
      forca: 11,
      destreza: 11,
      constituicao: 11,
      inteligencia: 18,
      sabedoria: 18,
      carisma: 15,
    },
  },
  {
    name: 'Sabujo',
    nickname: 'Sabujo',
    role: 'CSM — Chief Sabujo Meeple',
    photo: '/team/sabujo.jpeg',
    photoPosition: 'object-[center_15%]',
    photoScale: 'scale-150',
    rpgClass: 'Companheiro Lendário',
    joker: true,
  },
  {
    name: 'Laura Bobik',
    nickname: 'Law',
    role: 'CMM — Chief Marketing Meeple',
    photo: '/team/laura-bobik.jpeg',
    rpgClass: 'Feiticeira das Cores',
    attributes: {
      forca: 8,
      destreza: 16,
      constituicao: 12,
      inteligencia: 15,
      sabedoria: 14,
      carisma: 19,
    },
  },
  {
    name: 'Pedro Casella',
    nickname: 'Pella',
    role: 'COM — Chief Operations Meeple',
    photo: '/team/pedro-casella.jpeg',
    rpgClass: 'Mestre Estrategista',
    attributes: {
      forca: 11,
      destreza: 13,
      constituicao: 14,
      inteligencia: 16,
      sabedoria: 19,
      carisma: 17,
    },
  },
  {
    name: 'Jonathan Suzuki',
    nickname: 'Jo',
    role: 'CTM — Chief Technology Meeple',
    photo: '/team/jonathan-suzuki.jpeg',
    photoPosition: 'object-[top]',
    rpgClass: 'Artífice Digital',
    attributes: {
      forca: 9,
      destreza: 13,
      constituicao: 12,
      inteligencia: 19,
      sabedoria: 14,
      carisma: 13,
    },
  },
]

const SOCIALS = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/mazeps.br/',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: 'Spotify',
    href: 'https://open.spotify.com/show/4F5XP0krLmZIWJWxO2hftL',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.712 1.115a.623.623 0 0 1 .207.857zm1.223-2.722a.78.78 0 0 1-1.072.257c-2.687-1.652-6.785-2.131-9.965-1.166a.78.78 0 0 1-.434-1.494c3.632-1.057 8.147-.545 11.215 1.331a.78.78 0 0 1 .256 1.072zm.105-2.835C14.692 8.95 9.375 8.775 6.297 9.71a.937.937 0 1 1-.543-1.794c3.527-1.07 9.386-.863 13.088 1.329a.937.937 0 0 1-.928 1.622z" />
      </svg>
    ),
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@Mazeps-g5s',
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
]

const nextEventFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

export default function Route({ loaderData }: Route.ComponentProps) {
  const { nextEvent } = loaderData
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      {/* Abertura */}
      <header className="mb-14 flex flex-col items-center text-center">
        <FlamingoEasterEgg />
        <h1 className="font-brand mt-4 text-7xl tracking-wide sm:text-8xl">
          Mazeps
        </h1>
        <p className={`${UI_EYEBROW} mt-2`}>Sobre nós</p>
      </header>

      {/* Nossa história em casas de tabuleiro */}
      <section className="mb-20">
        <h2 className={`${UI_SECTION_TITLE} mb-8 text-center`}>
          Nossa história desde 2020
        </h2>
        <BoardTimeline stops={HISTORY} />
      </section>

      {/* A equipe em cartas */}
      <section className="mb-20">
        <div className="mb-8 text-center">
          <h2 className={UI_SECTION_TITLE}>A equipe</h2>
        </div>
        <ul className="flex flex-wrap justify-center gap-6">
          {TEAM.map((member, index) => (
            <li key={member.name}>
              <TeamCard member={member} number={index + 1} />
            </li>
          ))}
        </ul>
      </section>

      {/* Fechamento */}
      <section
        className={`${UI_CARD} relative overflow-hidden p-6 text-center sm:p-10`}
      >
        <div
          aria-hidden="true"
          className="bg-accent/25 pointer-events-none absolute -top-20 -left-20 h-56 w-56 rounded-full blur-3xl"
        />
        <h2 className="font-brand relative text-4xl tracking-wide sm:text-5xl">
          Venha jogar com a gente!
        </h2>
        <p className="text-foreground/75 relative mx-auto mt-3 max-w-lg">
          A próxima rodada está te esperando. Traga os amigos, escolha seu jogo
          e entre no labirinto.
        </p>

        {nextEvent?.date ? (
          <Link
            to={`/events/${nextEvent.id}`}
            viewTransition
            className="border-primary/50 bg-background hover:border-primary relative mx-auto mt-6 flex max-w-md items-center gap-4 rounded-2xl border p-4 text-left transition-colors"
          >
            <span className={`${UI_ICON_BADGE} h-12 w-12`}>
              <CalendarIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="text-foreground/60 block text-xs font-semibold tracking-wider uppercase">
                Próximo evento
              </span>
              <span className="block truncate font-semibold">
                {nextEvent.name}
              </span>
              <span className="text-foreground/70 block text-sm capitalize">
                {nextEventFormat.format(new Date(nextEvent.date))}
              </span>
            </span>
          </Link>
        ) : null}

        <div className="relative mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/events" viewTransition className={UI_BUTTON_PRIMARY}>
            Ver eventos
          </Link>
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className={UI_BUTTON_GHOST}
            >
              {social.icon}
              {social.label}
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
