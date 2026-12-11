import bcrypt from 'bcrypt'
import { Form, data, redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import Button from '~/components/button/button.component'
import Center from '~/components/center/center.component'
import GoogleLoginButton from '~/components/google-login-button/google-login-button.component'
import Spacer from '~/components/spacer/spacer.component'
import TextInput from '~/components/text-input/text-input.component'
import ThemedCheckbox from '~/components/themed-checkbox/themed-checkbox.component'
import { PrismaClientKnownRequestError } from '~/generated/prisma/internal/prismaNamespace'
import { safeReturnPath } from '~/lib/login-redirect'
import { cookieUserFields, setSession } from '~/services/session'

export async function loader({ context, request }: Route.LoaderArgs) {
  const returnTo = safeReturnPath(
    new URL(request.url).searchParams.get('voltar'),
  )
  if (context.currentUser) return redirect(returnTo ?? '/')

  return data({ returnTo })
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <>
      <BackButtonPortal to="/login" />
      <Center className="align-center grid place-content-center">
        <h1 className="flex justify-center text-lg">Cadastrar</h1>
        <Form method="post" viewTransition>
          {loaderData?.returnTo && (
            <input type="hidden" name="voltar" value={loaderData.returnTo} />
          )}
          <TextInput
            id="name"
            name="name"
            type="text"
            required={true}
            label="Nome"
          />
          <Spacer size="sm" />
          <TextInput
            id="nickname"
            name="nickname"
            type="text"
            required={true}
            label="Apelido"
          />
          <Spacer size="sm" />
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
          />
          <Spacer size="sm" />
          <label className="flex cursor-pointer items-start gap-3 text-left">
            <ThemedCheckbox
              name="newsletterSubscribed"
              value="on"
              wrapperClassName="mt-0.5"
            />
            <span className="text-foreground/95 text-sm leading-snug font-medium [text-wrap:balance]">
              Quero receber as novidades sobre eventos e comunicados do Mazeps.
            </span>
          </label>
          <Spacer size="md" />
          {actionData?.error ? (
            <>
              <div className="text-error">{actionData.error}</div>
              <Spacer size="sm" />
            </>
          ) : null}
          <Button className="w-full" type="submit">
            Cadastrar
          </Button>
        </Form>
        <Spacer size="sm" />
        <GoogleLoginButton returnTo={loaderData?.returnTo} />
      </Center>
    </>
  )
}

export async function action({ request, context }: Route.ActionArgs) {
  try {
    const formData = await request.formData()
    const name = formData.get('name') as string
    const nickname = formData.get('nickname') as string
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const newsletterSubscribed = formData.get('newsletterSubscribed') === 'on'
    const returnTo = safeReturnPath(formData.get('voltar'))
    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await context.prisma.user.create({
      data: {
        name,
        nickname,
        email,
        password: hashedPassword,
        newsletterSubscribed,
      },
      select: cookieUserFields,
    })

    return redirect(returnTo ?? '/', {
      headers: {
        'Set-Cookie': await setSession(request, user),
      },
    })
  } catch (error) {
    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return data({ error: 'Email já está em uso' })
    }

    if (error instanceof Error) {
      return data({ error: error.message })
    }

    throw error
  }
}
