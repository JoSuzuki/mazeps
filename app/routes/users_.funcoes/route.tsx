import { redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Link from '~/components/link/link.component'
import { UI_CARD, UI_CARD_ITEM, UI_EYEBROW } from '~/components/ui/ui-styles'
import { Role } from '~/generated/prisma/enums'
import { getAvatarUrl } from '~/lib/avatar'

export function meta() {
  return [{ title: 'Funções dos perfis | Mazeps' }]
}

type Person = {
  id: number
  name: string
  nickname: string
  avatarUrl: string
}

/** Só admins: quem é admin, staff, apoiador ou crítico, sem o resto da lista. */
export async function loader({ context }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')
  if (context.currentUser.role !== Role.ADMIN) return redirect('/')

  const users = await context.prisma.user.findMany({
    where: {
      OR: [
        { role: { in: [Role.ADMIN, Role.STAFF] } },
        { isSupporter: true },
        { isCritic: true },
      ],
    },
    orderBy: { nickname: 'asc' },
    select: {
      id: true,
      name: true,
      nickname: true,
      email: true,
      avatarUrl: true,
      role: true,
      isSupporter: true,
      isCritic: true,
    },
  })

  const toPerson = (user: (typeof users)[number]): Person => ({
    id: user.id,
    name: user.name,
    nickname: user.nickname,
    avatarUrl: getAvatarUrl(user.avatarUrl, user.email, 64),
  })

  return {
    groups: [
      {
        key: 'admin',
        title: 'Admins',
        description: 'Podem tudo no site.',
        people: users.filter((u) => u.role === Role.ADMIN).map(toPerson),
      },
      {
        key: 'staff',
        title: 'Staff',
        description:
          'Ajudam nos eventos: veem os secretos e adicionam participantes nos abertos.',
        people: users.filter((u) => u.role === Role.STAFF).map(toPerson),
      },
      {
        key: 'apoiadores',
        title: 'Apoiadores',
        description: 'Aparecem com destaque e na faixa da página inicial.',
        people: users.filter((u) => u.isSupporter).map(toPerson),
      },
      {
        key: 'criticos',
        title: 'Críticos',
        description: 'Escrevem e publicam no Prêmio B.E.P.I.S.',
        people: users.filter((u) => u.isCritic).map(toPerson),
      },
    ],
  }
}

function PersonAvatar({ person }: { person: Person }) {
  return person.avatarUrl ? (
    <img
      src={person.avatarUrl}
      alt=""
      width={36}
      height={36}
      loading="lazy"
      referrerPolicy="no-referrer"
      className="bg-surface h-9 w-9 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span className="bg-primary text-on-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">
      {person.nickname.charAt(0).toUpperCase()}
    </span>
  )
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { groups } = loaderData

  return (
    <>
      <BackButtonPortal to="/users" />
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <header className="mb-8 text-center">
          <h1 className="font-brand mb-2 text-4xl tracking-wide">Funções</h1>
          <p className="text-foreground/60 text-sm tracking-[0.2em] uppercase">
            Quem tem cada função no Mazeps
          </p>
        </header>

        <nav
          aria-label="Ir para a função"
          className="mb-8 flex flex-wrap justify-center gap-2"
        >
          {groups.map((group) => (
            <a
              key={group.key}
              href={`#${group.key}`}
              className={`${UI_CARD_ITEM} px-4 py-1.5 text-sm font-semibold hover:no-underline`}
            >
              {group.title}{' '}
              <span className="text-foreground/55">{group.people.length}</span>
            </a>
          ))}
        </nav>

        <div className="grid gap-6 md:grid-cols-2">
          {groups.map((group) => (
            <section
              key={group.key}
              id={group.key}
              className={`${UI_CARD} scroll-mt-24 p-5 sm:p-6`}
            >
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="text-2xl font-black">{group.title}</h2>
                <span className={UI_EYEBROW}>
                  {group.people.length}{' '}
                  {group.people.length === 1 ? 'perfil' : 'perfis'}
                </span>
              </div>
              <p className="text-foreground/60 -mt-2 mb-4 text-sm">
                {group.description}
              </p>
              {group.people.length === 0 ? (
                <p className="text-foreground/50 text-sm">Ninguém ainda.</p>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2">
                  {group.people.map((person) => (
                    <li key={person.id}>
                      <Link
                        to={`/users/${person.id}`}
                        viewTransition
                        className={`${UI_CARD_ITEM} hover:border-foreground/30 flex min-w-0 items-center gap-3 p-2.5 transition-colors hover:no-underline`}
                      >
                        <PersonAvatar person={person} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            @{person.nickname}
                          </span>
                          <span className="text-foreground/55 block truncate text-xs">
                            {person.name}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  )
}
