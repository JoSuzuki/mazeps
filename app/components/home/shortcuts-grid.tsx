import { Link } from 'react-router'
import {
  CalendarIcon,
  CrownIcon,
  DiceIcon,
  HeadphonesIcon,
  InfoIcon,
  PuzzleIcon,
  UserIcon,
} from './home-icons'

type Shortcut = {
  label: string
  hint: string
  to: string
  icon: React.ReactNode
}

function getShortcuts(isLoggedIn: boolean): Shortcut[] {
  return [
    {
      label: 'Sobre',
      hint: 'Conheça o Mazeps',
      to: '/mazeps',
      icon: <InfoIcon className="h-7 w-7" />,
    },
    {
      label: 'Eventos',
      hint: 'Encontros e inscrições',
      to: '/events',
      icon: <CalendarIcon className="h-7 w-7" />,
    },
    {
      label: 'Jogos',
      hint: 'Jogue online',
      to: '/games',
      icon: <DiceIcon className="h-7 w-7" />,
    },
    {
      label: 'Enigmas',
      hint: 'Desafie sua mente',
      to: '/enigmas',
      icon: <PuzzleIcon className="h-7 w-7" />,
    },
    {
      label: 'Hall da Fama',
      hint: 'Quem já venceu',
      to: '/enigmas/halldafama',
      icon: <CrownIcon className="h-7 w-7" />,
    },
    {
      label: 'Podcast',
      hint: 'Ouça a gente',
      to: '#podcast',
      icon: <HeadphonesIcon className="h-7 w-7" />,
    },
    {
      label: 'Meu Perfil',
      hint: isLoggedIn ? 'Conquistas e dados' : 'Entre ou cadastre-se',
      to: isLoggedIn ? '/profile' : '/login?voltar=%2Fprofile',
      icon: <UserIcon className="h-7 w-7" />,
    },
  ]
}

/** Grade de atalhos com ícones grandes. */
export default function ShortcutsGrid({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <nav
      aria-label="Atalhos"
      className="flex flex-wrap justify-center gap-3 sm:gap-4"
    >
      {getShortcuts(isLoggedIn).map((shortcut) => {
        const content = (
          <>
            <span className="bg-primary text-on-primary flex h-14 w-14 items-center justify-center rounded-2xl shadow-md transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-6deg]">
              {shortcut.icon}
            </span>
            <span className="font-brand mt-3 text-xl tracking-wide">
              {shortcut.label}
            </span>
            <span className="text-on-background/60 text-xs">
              {shortcut.hint}
            </span>
          </>
        )
        const className =
          'group border-on-background/15 bg-[color-mix(in_srgb,var(--color-on-background)_5%,var(--color-background))] hover:border-primary/60 flex w-[calc(50%_-_0.375rem)] flex-col items-center rounded-3xl border px-2 py-5 sm:w-[calc(25%_-_0.75rem)] lg:w-[calc(14.2857%_-_0.86rem)] text-center transition-[border-color,transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lg'

        return shortcut.to.startsWith('#') ? (
          <a key={shortcut.label} href={shortcut.to} className={className}>
            {content}
          </a>
        ) : (
          <Link
            key={shortcut.label}
            to={shortcut.to}
            className={className}
            viewTransition
          >
            {content}
          </Link>
        )
      })}
    </nav>
  )
}
