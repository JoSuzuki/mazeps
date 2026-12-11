import { Form, Link } from 'react-router'
import type { Route } from './+types/route'
import { UI_BUTTON_PRIMARY, UI_CARD } from '~/components/ui/ui-styles'

/*
 * Link "Não quero mais avisos deste evento" dos e-mails.
 * Funciona sem login (o token identifica o pré check-in).
 * Pede um clique de confirmação: alguns e-mails abrem links sozinhos para
 * checar segurança, e isso não pode descadastrar ninguém.
 */

export function meta() {
  return [
    { title: 'Avisos do evento | Mazeps' },
    { name: 'robots', content: 'noindex' },
  ]
}

async function findPreCheckIn(
  context: Route.LoaderArgs['context'],
  token: string,
) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null
  return context.prisma.eventPreCheckIn.findUnique({
    where: { unsubscribeToken: token },
    select: {
      id: true,
      emailOptOut: true,
      event: { select: { id: true, name: true } },
    },
  })
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const preCheckIn = await findPreCheckIn(context, params.token)
  return {
    found: Boolean(preCheckIn),
    eventId: preCheckIn?.event.id ?? null,
    eventName: preCheckIn?.event.name ?? null,
    alreadyOut: preCheckIn?.emailOptOut ?? false,
  }
}

export async function action({ params, context }: Route.ActionArgs) {
  const preCheckIn = await findPreCheckIn(context, params.token)
  if (!preCheckIn) return { done: false }
  await context.prisma.eventPreCheckIn.update({
    where: { id: preCheckIn.id },
    data: { emailOptOut: true },
  })
  return { done: true }
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { found, eventId, eventName, alreadyOut } = loaderData
  const done = actionData?.done || alreadyOut

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center px-6 py-10">
      <div className={`${UI_CARD} w-full p-8 text-center`}>
        {!found ? (
          <>
            <h1 className="text-2xl font-black">Link inválido</h1>
            <p className="text-foreground/70 mt-3">
              Este link não existe mais. Talvez o pré check-in tenha sido
              cancelado.
            </p>
          </>
        ) : done ? (
          <>
            <h1 className="text-2xl font-black">Pronto!</h1>
            <p className="text-foreground/70 mt-3">
              Você não vai mais receber avisos de <strong>{eventName}</strong>.
            </p>
            <p className="text-foreground/60 mt-3 text-sm">
              Mudou de ideia? É só fazer o pré check-in de novo na{' '}
              <Link to={`/events/${eventId}`} className="underline">
                página do evento
              </Link>
              .
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-black">Parar os avisos?</h1>
            <p className="text-foreground/70 mt-3">
              Você deixa de receber os avisos de <strong>{eventName}</strong> no
              site e por e-mail.
            </p>
            <Form method="post" className="mt-6">
              <button type="submit" className={UI_BUTTON_PRIMARY}>
                Não quero mais avisos deste evento
              </button>
            </Form>
          </>
        )}
      </div>
    </div>
  )
}
