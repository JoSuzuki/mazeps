import { redirect } from 'react-router'
import type { Route } from './+types/route'
import { safeReturnPath } from '~/lib/login-redirect'
import { loginReturnCookie } from '~/lib/login-redirect.server'
import {
  authenticator,
  mapPrismaToCurrentUser,
  sessionStorage,
} from '~/services/session'

export async function loader({ request }: Route.LoaderArgs) {
  let session = await sessionStorage.getSession(request.headers.get('cookie'))
  let user = session.get('user')
  const returnTo =
    safeReturnPath(
      await loginReturnCookie.parse(request.headers.get('cookie')),
    ) ?? '/'
  if (user) return redirect(returnTo)

  let prismaUser = await authenticator.authenticate('google', request)
  session.set('user', mapPrismaToCurrentUser(prismaUser))
  const headers = new Headers()
  headers.append('Set-Cookie', await sessionStorage.commitSession(session))
  headers.append(
    'Set-Cookie',
    await loginReturnCookie.serialize('', { maxAge: 0 }),
  )
  return redirect(returnTo, { headers })
}

export async function action({ request }: Route.ActionArgs) {
  let session = await sessionStorage.getSession(request.headers.get('cookie'))
  let user = session.get('user')
  const returnTo = safeReturnPath(
    (await request.clone().formData()).get('voltar'),
  )
  if (user) return redirect(returnTo ?? '/')

  // Guarda para onde voltar enquanto a pessoa vai e volta do Google.
  try {
    await authenticator.authenticate('google', request)
  } catch (thrown) {
    if (thrown instanceof Response && returnTo) {
      thrown.headers.append(
        'Set-Cookie',
        await loginReturnCookie.serialize(returnTo),
      )
    }
    throw thrown
  }
}
