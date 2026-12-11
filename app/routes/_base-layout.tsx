import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import type { Route } from './+types/_base-layout'
import { BackButtonPortalContainer } from '~/components/back-button-portal/back-button-portal.component'
import Link from '~/components/link/link.component'
import MenuNavigation from '~/components/menu-navigation/menu-navigation.component'
import PageLoading from '~/components/page-loading/page-loading.component'
import Title from '~/components/title/title.component'
import { Role } from '~/generated/prisma/enums'
import { getAvatarUrl } from '~/lib/avatar'
import ThemeSwitcher from '~/components/theme-switcher/theme-switcher'
import { loginUrl } from '~/lib/login-redirect'

export const meta = ({}: Route.MetaArgs) => {
  return [
    { title: 'Mazeps' },
    {
      name: 'description',
      content:
        'Eventos, jogos online, enigmas e podcasts da comunidade Mazeps. Venha jogar com a gente!',
    },
  ]
}

export const loader = async ({ context, request }: Route.LoaderArgs) => {
  const currentUser = context.currentUser
  let avatarUrl: string | null = null
  let unreadNotifications = 0
  if (currentUser) {
    // No próprio perfil os avisos são marcados como vistos: sem ponto lá.
    const onProfile = new URL(request.url).pathname === '/profile'
    // O menu nunca deve quebrar por causa dos avisos.
    try {
      unreadNotifications = onProfile
        ? 0
        : await context.prisma.notification.count({
            where: { userId: currentUser.id, readAt: null },
          })
    } catch {
      unreadNotifications = 0
    }
    const user = await context.prisma.user
      .findUnique({
        where: { id: currentUser.id },
        select: { avatarUrl: true, email: true },
      })
      .catch(() => null)
    avatarUrl = getAvatarUrl(
      user?.avatarUrl ?? null,
      user?.email ?? currentUser.email,
      96,
    )
  }
  return { currentUser, avatarUrl, unreadNotifications }
}

// Recarrega o menu a cada navegação para o ponto de avisos ficar em dia
// (aparecer quando chega aviso novo, sumir depois de abrir o perfil).
export const shouldRevalidate = () => true

type NavItem = { to: string; label: string; transitionName: string }

const NAV_ITEMS: NavItem[] = [
  { to: '/mazeps', label: 'Sobre', transitionName: 'nav-mazeps' },
  { to: '/events', label: 'Eventos', transitionName: 'nav-events' },
  { to: '/games', label: 'Jogos', transitionName: 'nav-games' },
  { to: '/enigmas', label: 'Enigmas', transitionName: 'nav-enigmas' },
  { to: '/quiz', label: 'Quiz', transitionName: 'nav-quiz' },
  { to: '/bepis', label: 'BEPIS', transitionName: 'nav-bepis' },
]

const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-primary text-on-primary shadow-sm'
      : 'text-foreground/80 hover:bg-foreground/10 hover:text-foreground'
  }`

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `mx-2 rounded-xl px-4 py-2.5 font-medium transition-colors ${
    isActive ? 'bg-primary text-on-primary' : 'hover:bg-foreground/10'
  }`

function Avatar({
  src,
  name,
  size = 'md',
  hasNotice = false,
}: {
  src: string | null
  name: string
  size?: 'md' | 'lg'
  /** Ponto no canto: há avisos novos no perfil. */
  hasNotice?: boolean
}) {
  const dimension = size === 'lg' ? 'h-10 w-10' : 'h-9 w-9'
  const image = src ? (
    <img
      src={src}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      className={`${dimension} ring-primary bg-surface shrink-0 rounded-full object-cover ring-2`}
    />
  ) : (
    <span
      className={`${dimension} bg-primary text-on-primary flex shrink-0 items-center justify-center rounded-full font-bold`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
  if (!hasNotice) return image
  return (
    <span className="relative inline-flex shrink-0">
      {image}
      <span
        aria-hidden
        className="bg-error ring-background absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full ring-2"
      />
    </span>
  )
}

export default function Route({ loaderData, matches }: Route.ComponentProps) {
  const { currentUser, avatarUrl, unreadNotifications } = loaderData
  const hasNotice = unreadNotifications > 0
  const isInHome = matches.some((match) => match?.id === 'routes/_index')
  const location = useLocation()
  const loginHref = loginUrl(location.pathname + location.search)
  const isAdmin = currentUser?.role === Role.ADMIN
  const mainRef = useRef<HTMLElement>(null)
  const [scrolled, setScrolled] = useState(false)

  // Sombra no menu quando o conteúdo rola por baixo dele.
  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    const onScroll = () => setScrolled(main.scrollTop > 4)
    onScroll()
    main.addEventListener('scroll', onScroll, { passive: true })
    return () => main.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <nav
        id="main-nav"
        className={`border-foreground/10 bg-background/90 relative z-50 flex items-center gap-2 border-b px-3 py-2.5 backdrop-blur-md transition-shadow sm:gap-3 sm:px-5 ${
          scrolled ? 'shadow-[0_8px_24px_-16px_rgba(0,0,0,0.6)]' : ''
        }`}
      >
        <BackButtonPortalContainer />
        {!isInHome && (
          <Link
            to="/"
            className="mx-1 hover:no-underline"
            viewTransition
            aria-label="Página inicial"
          >
            <Title size="navbar" />
          </Link>
        )}
        <ThemeSwitcher />

        <div className="ml-auto flex items-center gap-1 max-sm:hidden">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={desktopLinkClass}
              style={{ viewTransitionName: item.transitionName }}
              viewTransition
            >
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/users"
              className={desktopLinkClass}
              style={{ viewTransitionName: 'nav-users' }}
              viewTransition
            >
              Usuários
            </NavLink>
          )}
        </div>

        <div className="flex items-center gap-2 max-sm:ml-auto sm:ml-2">
          {currentUser ? (
            <NavLink
              to="/profile"
              viewTransition
              title={hasNotice ? 'Meu perfil · avisos novos' : 'Meu perfil'}
              className={({ isActive }) =>
                `group flex items-center gap-2 rounded-full py-1 pr-1 pl-1 transition-colors sm:pl-3 ${
                  isActive ? 'bg-foreground/10' : 'hover:bg-foreground/10'
                }`
              }
            >
              <span className="text-foreground/90 max-w-[9rem] truncate text-sm font-medium max-sm:hidden">
                {currentUser.nickname}
              </span>
              <Avatar
                src={avatarUrl}
                name={currentUser.nickname}
                hasNotice={hasNotice}
              />
              <span className="sr-only">
                Meu perfil
                {hasNotice &&
                  ` (${unreadNotifications} ${unreadNotifications === 1 ? 'aviso novo' : 'avisos novos'})`}
              </span>
            </NavLink>
          ) : (
            <Link
              to={loginHref}
              viewTransition
              className="bg-primary text-on-primary rounded-full px-4 py-1.5 text-sm font-semibold shadow-sm transition-transform hover:scale-[1.03] hover:no-underline"
            >
              Entrar
            </Link>
          )}

          <MenuNavigation className="sm:hidden">
            {(closeMenu) => (
              <>
                {currentUser && (
                  <div className="border-foreground/10 mx-2 mb-2 flex items-center gap-3 border-b px-2 pt-1 pb-3">
                    <Avatar
                      src={avatarUrl}
                      name={currentUser.nickname}
                      size="lg"
                      hasNotice={hasNotice}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {currentUser.nickname}
                      </p>
                      <p className="text-foreground/60 truncate text-xs">
                        {currentUser.name}
                      </p>
                    </div>
                  </div>
                )}
                <NavLink
                  to="/"
                  end
                  className={mobileLinkClass}
                  onClick={closeMenu}
                  viewTransition
                >
                  Início
                </NavLink>
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={mobileLinkClass}
                    onClick={closeMenu}
                    viewTransition
                  >
                    {item.label}
                  </NavLink>
                ))}
                {isAdmin && (
                  <NavLink
                    to="/users"
                    className={mobileLinkClass}
                    onClick={closeMenu}
                    viewTransition
                  >
                    Usuários
                  </NavLink>
                )}
                {currentUser ? (
                  <NavLink
                    to="/profile"
                    className={mobileLinkClass}
                    onClick={closeMenu}
                    viewTransition
                  >
                    Meu Perfil
                  </NavLink>
                ) : (
                  <NavLink
                    to={loginHref}
                    className={mobileLinkClass}
                    onClick={closeMenu}
                    viewTransition
                  >
                    Entrar
                  </NavLink>
                )}
              </>
            )}
          </MenuNavigation>
        </div>
      </nav>
      <main ref={mainRef} className="relative min-h-0 flex-1 overflow-y-auto">
        <Outlet />
        <PageLoading />
      </main>
    </>
  )
}
