import { Form, data, redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import GoogleLoginButton from '~/components/google-login-button/google-login-button.component'
import Link from '~/components/link/link.component'
import LinkButton from '~/components/link-button/link-button.component'
import Spacer from '~/components/spacer/spacer.component'
import TextInput from '~/components/text-input/text-input.component'
import { returnPathFromRequest, safeReturnPath } from '~/lib/login-redirect'
import { authenticator, setSession } from '~/services/session'

export async function loader({ context, request }: Route.LoaderArgs) {
  const returnTo = returnPathFromRequest(request)
  if (context.currentUser) return redirect(returnTo ?? '/')

  const url = new URL(request.url)
  // Veio de outra página sem ?voltar: fixa na URL para não se perder
  // se a senha estiver errada e a página recarregar.
  if (returnTo && !url.searchParams.has('voltar')) {
    url.searchParams.set('voltar', returnTo)
    return redirect(url.pathname + url.search)
  }
  const resetSuccess = url.searchParams.get('reset') === '1'
  const expired = url.searchParams.get('expired') === '1'

  return data({ resetSuccess, expired, returnTo })
}

export const meta = ({}: Route.MetaArgs) => {
  return [{ title: 'Mazeps - Login' }]
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <BackButtonPortal to="/" />
      <Center className="align-center grid place-content-center">
        <h1 className="flex justify-center text-lg">Login</h1>
        <Form method="post" viewTransition>
          {loaderData?.returnTo && (
            <input type="hidden" name="voltar" value={loaderData.returnTo} />
          )}
          <TextInput
            id="email"
            name="email"
            label="Email"
            type="email"
            required={true}
          />
          <Spacer size="sm" />
          <TextInput
            id="password"
            name="password"
            label="Senha"
            type="password"
            required={true}
            autoComplete="current-password"
          />
          <div className="flex justify-end">
            <Link className="text-xs" to="/forgot-password">
              Esqueceu a senha?
            </Link>
          </div>

          {loaderData?.resetSuccess ? (
            <>
              <Spacer size="sm" />
              <div className="border-success/30 bg-success/10 text-success rounded-lg border px-4 py-3 text-sm">
                Senha redefinida com sucesso! Faça login com sua nova senha.
              </div>
            </>
          ) : null}
          {loaderData?.expired ? (
            <>
              <Spacer size="sm" />
              <div className="border-warning/30 bg-warning/10 text-warning rounded-lg border px-4 py-3 text-sm">
                O link de redefinição expirou. Solicite um novo.
              </div>
            </>
          ) : null}
          {actionData?.error ? (
            <>
              <Spacer size="sm" />
              <div className="text-error">{actionData.error}</div>
            </>
          ) : null}
          <Spacer size="md" />
          <Button className="w-full" type="submit">
            Login
          </Button>
        </Form>
        <Spacer size="sm" />
        <GoogleLoginButton returnTo={loaderData?.returnTo} />
        <Spacer size="sm" />
        <LinkButton
          to={
            loaderData?.returnTo
              ? `/sign-up?voltar=${encodeURIComponent(loaderData.returnTo)}`
              : '/sign-up'
          }
          styleType="secondary"
          className="block w-full"
        >
          Cadastre-se
        </LinkButton>
      </Center>
    </>
  )
}

export async function action({ request }: Route.ActionArgs) {
  try {
    const returnTo = safeReturnPath(
      (await request.clone().formData()).get('voltar'),
    )
    let user = await authenticator.authenticate('email-password', request)

    return redirect(returnTo ?? '/', {
      headers: {
        'Set-Cookie': await setSession(request, user),
      },
    })
  } catch (error) {
    if (error instanceof Error) {
      return data({ error: error.message })
    }

    throw error
  }
}
