import { useState } from 'react'
import { Form, redirect } from 'react-router'
import type { Route } from './+types/route'
import Center from '~/components/center/center.component'
import Link from '~/components/link/link.component'
import LinkButton from '~/components/link-button/link-button.component'
import Pagination from '~/components/pagination/pagination.component'
import { Role } from '~/generated/prisma/enums'
import { getAvatarUrl } from '~/lib/avatar'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import { isPrismaMissingDbColumnError } from '~/lib/prisma-missing-column.server'

export async function loader({ context, request }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')
  if (context.currentUser.role !== Role.ADMIN) return redirect('/')

  const url = new URL(request.url)
  const rawPage = Number(url.searchParams.get('page') || 1)
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
  const search = (url.searchParams.get('search') || '').trim()
  const limit = 12
  const skip = (page - 1) * limit

  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { nickname: { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
        ],
      }
    : {}

  const listArgs = {
    where,
    skip,
    take: limit,
    orderBy: { name: 'asc' as const },
  }

  let users
  try {
    users = await context.prisma.user.findMany({
      ...listArgs,
      // Só o necessário para a lista: evita vazar password e reduz risco de falha na
      // serialização do loader (ex.: datas inválidas em campos não usados na UI).
      select: {
        id: true,
        name: true,
        nickname: true,
        email: true,
        role: true,
        isSupporter: true,
        avatarUrl: true,
      },
    })
  } catch (e) {
    if (!isPrismaMissingDbColumnError(e)) throw e
    const rows = await context.prisma.user.findMany({
      ...listArgs,
      select: {
        id: true,
        name: true,
        nickname: true,
        email: true,
        role: true,
        avatarUrl: true,
      },
    })
    users = rows.map((u) => ({ ...u, isSupporter: false }))
  }

  const totalCount = await context.prisma.user.count({ where })

  const totalPages = Math.ceil(totalCount / limit)

  const usersWithAvatar = users.map((u) => ({
    ...u,
    avatarUrl: getAvatarUrl(u.avatarUrl, u.email, 48),
  }))

  return {
    users: usersWithAvatar,
    search,
    pagination: { currentPage: page, totalPages, totalCount },
  }
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}

function UserAvatar({
  user,
  size = 'md',
}: {
  user: { name: string; avatarUrl: string }
  size?: 'sm' | 'md'
}) {
  const [error, setError] = useState(false)
  const sizeClass = size === 'sm' ? 'h-10 w-10' : 'h-12 w-12'

  if (error) {
    return (
      <div
        className={`${sizeClass} bg-foreground/10 flex shrink-0 items-center justify-center rounded-full text-sm font-semibold`}
      >
        {getInitials(user.name)}
      </div>
    )
  }

  return (
    <img
      src={user.avatarUrl}
      alt=""
      className={`${sizeClass} shrink-0 rounded-full object-cover`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
    />
  )
}

export default function Route({ loaderData }: Route.ComponentProps) {
  return (
    <Center>
      <div className="mx-auto max-w-5xl px-6 py-10">
        {/* Header */}
        <header className="mb-10 text-center">
          <h1 className="font-brand mb-2 text-4xl tracking-wide">Usuários</h1>
          <p className="text-foreground/60 text-sm tracking-[0.2em] uppercase">
            Busque e gerencie os membros do Mazeps
          </p>
          <div className="mt-5">
            <LinkButton
              styleType="secondary"
              to="/users/funcoes"
              viewTransition
            >
              Funções
            </LinkButton>
          </div>
        </header>

        {/* Barra de pesquisa */}
        <section className="border-foreground/10 bg-background/60 mb-8 rounded-2xl border p-5 shadow-sm">
          <Form
            method="get"
            className="flex flex-col gap-4 sm:flex-row sm:items-center"
          >
            <input type="hidden" name="page" value="1" />
            <div className="relative flex-1">
              <span className="text-foreground/50 absolute top-1/2 left-4 -translate-y-1/2">
                <SearchIcon />
              </span>
              <input
                type="search"
                name="search"
                placeholder="Buscar por nome, apelido ou e-mail..."
                defaultValue={loaderData.search}
                className="border-foreground/20 focus:border-foreground/50 placeholder:text-foreground/40 w-full rounded-xl border bg-transparent py-3 pr-4 pl-12 text-sm transition-colors outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-primary text-on-primary flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition-opacity hover:opacity-90"
              >
                <SearchIcon className="opacity-90" />
                Buscar
              </button>
              {loaderData.search && (
                <Link
                  to="/users"
                  className="border-foreground/20 hover:bg-foreground/5 flex items-center rounded-xl border px-5 py-3 text-sm transition-colors"
                >
                  Limpar
                </Link>
              )}
            </div>
          </Form>
        </section>

        {/* Resultados */}
        <section className="border-foreground/10 bg-background/60 overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-foreground/10 flex flex-col gap-4 border-b px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-foreground/60 text-sm">
              {loaderData.search ? (
                <>
                  <span className="text-foreground/80 font-semibold">
                    {loaderData.pagination.totalCount}
                  </span>{' '}
                  {loaderData.pagination.totalCount === 1
                    ? 'resultado'
                    : 'resultados'}
                </>
              ) : (
                <>
                  <span className="text-foreground/80 font-semibold">
                    {loaderData.pagination.totalCount}
                  </span>{' '}
                  {loaderData.pagination.totalCount === 1
                    ? 'usuário'
                    : 'usuários'}
                </>
              )}
            </p>
          </div>

          {loaderData.users.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="bg-foreground/10 mb-4 flex h-16 w-16 items-center justify-center rounded-full text-2xl">
                <SearchIcon className="text-foreground/40" />
              </div>
              <p className="text-foreground/60 mb-1 text-base font-medium">
                {loaderData.search
                  ? 'Nenhum usuário encontrado'
                  : 'Nenhum usuário cadastrado'}
              </p>
              <p className="text-foreground/50 mb-6 text-sm">
                {loaderData.search
                  ? 'Tente outros termos de busca.'
                  : 'Os usuários aparecerão aqui quando se cadastrarem.'}
              </p>
              {loaderData.search && (
                <Link
                  to="/users"
                  className="text-primary text-sm font-medium underline underline-offset-2"
                >
                  Limpar busca
                </Link>
              )}
            </div>
          ) : (
            <>
              {/* Tabela desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-foreground/10 bg-foreground/5 border-b">
                      <th className="text-foreground/60 px-6 py-4 text-left text-xs font-semibold tracking-wider uppercase">
                        Usuário
                      </th>
                      <th className="text-foreground/60 px-6 py-4 text-left text-xs font-semibold tracking-wider uppercase">
                        E-mail
                      </th>
                      <th className="text-foreground/60 px-6 py-4 text-left text-xs font-semibold tracking-wider uppercase">
                        Role
                      </th>
                      <th className="text-foreground/60 px-6 py-4 text-right text-xs font-semibold tracking-wider uppercase">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-foreground/10 divide-y">
                    {loaderData.users.map((user) => (
                      <tr
                        key={user.id}
                        className="hover:bg-foreground/5 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <Link
                            to={`/users/${user.id}`}
                            viewTransition
                            className="group flex items-center gap-3"
                          >
                            <UserAvatar user={user} size="sm" />
                            <div>
                              <SupporterNameDisplay
                                name={user.name}
                                isSupporter={user.isSupporter}
                                nameClassName="font-medium group-hover:underline"
                              />
                              <p className="text-foreground/50 text-xs">
                                <SupporterNameDisplay
                                  name={`@${user.nickname}`}
                                  isSupporter={user.isSupporter}
                                  nameClassName="text-foreground/50 text-xs"
                                />
                              </p>
                            </div>
                          </Link>
                        </td>
                        <td className="text-foreground/80 px-6 py-4 text-sm">
                          {user.email}
                        </td>
                        <td className="px-6 py-4">
                          <span className="border-foreground/20 bg-foreground/5 rounded-full border px-2.5 py-1 text-xs font-medium tracking-wider uppercase">
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <LinkButton
                            styleType="secondary"
                            to={`/users/${user.id}/edit`}
                            className="text-xs"
                          >
                            Editar
                          </LinkButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cards mobile */}
              <div className="divide-foreground/10 divide-y md:hidden">
                {loaderData.users.map((user) => (
                  <div
                    key={user.id}
                    className="hover:bg-foreground/5 flex gap-3 px-6 py-4 transition-colors"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Link to={`/users/${user.id}`} viewTransition>
                        <UserAvatar user={user} size="md" />
                      </Link>
                      <span className="border-foreground/20 bg-foreground/5 rounded-full border px-2 py-0.5 text-xs font-medium uppercase">
                        {user.role}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <Link
                        to={`/users/${user.id}`}
                        viewTransition
                        className="group flex min-w-0 flex-col gap-0.5"
                      >
                        <SupporterNameDisplay
                          name={user.name}
                          isSupporter={user.isSupporter}
                          className="line-clamp-2"
                          nameClassName="font-medium group-hover:underline"
                        />
                        <p className="text-foreground/50 line-clamp-1 text-sm">
                          <SupporterNameDisplay
                            name={`@${user.nickname}`}
                            isSupporter={user.isSupporter}
                            className="max-w-full min-w-0"
                            nameClassName="text-foreground/50 text-sm"
                          />
                        </p>
                      </Link>
                      <div className="flex justify-end">
                        <LinkButton
                          styleType="secondary"
                          to={`/users/${user.id}/edit`}
                          className="shrink-0 text-xs"
                        >
                          Editar
                        </LinkButton>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Paginação */}
        {loaderData.pagination.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <Pagination
              currentPage={loaderData.pagination.currentPage}
              totalPages={loaderData.pagination.totalPages}
              baseUrl="/users"
            />
          </div>
        )}
      </div>
    </Center>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const message =
    error && error instanceof Error
      ? error.message
      : 'Erro ao carregar usuários'
  const stack = error && error instanceof Error ? error.stack : undefined

  return (
    <div className="mx-auto max-w-xl p-8">
      <h1 className="mb-4 text-xl font-semibold">Erro na página de Usuários</h1>
      <p className="text-error mb-4">{message}</p>
      {import.meta.env.DEV && stack && (
        <pre className="bg-foreground/5 overflow-x-auto rounded p-4 text-xs">
          <code>{stack}</code>
        </pre>
      )}
      <p className="text-foreground/70 mt-4 text-sm">
        Se o erro mencionar &quot;column does not exist&quot;,
        &quot;isCritic&quot; ou &quot;isSupporter&quot;, a base pode estar atrás
        do schema do código.
        {import.meta.env.DEV ? (
          <>
            {' '}
            Aqui em desenvolvimento, execute{' '}
            <code className="bg-foreground/5 rounded px-1">
              npx prisma migrate dev
            </code>
            .
          </>
        ) : (
          <>
            {' '}
            Em produção as migrations devem aplicar-se no deploy; o arranque do
            servidor também corre{' '}
            <code className="bg-foreground/5 rounded px-1">
              npx prisma migrate deploy
            </code>
            . Verifique os logs do release/deploy e se o{' '}
            <code className="bg-foreground/5 rounded px-1">DATABASE_URL</code>{' '}
            aponta para a base certa.
          </>
        )}
      </p>
    </div>
  )
}
