import { Link, useFetcher } from 'react-router'
import { UI_BUTTON_PRIMARY } from '~/components/ui/ui-styles'
import { loginUrl } from '~/lib/login-redirect'

/**
 * Pré check-in de um evento EM BREVE. Não é participação: só faz a pessoa
 * receber os avisos do evento (no site e por e-mail).
 */
export default function PreCheckInButton({
  eventId,
  isLoggedIn,
  done,
  compact = false,
}: {
  eventId: number
  isLoggedIn: boolean
  done: boolean
  compact?: boolean
}) {
  const fetcher = useFetcher()
  const pendingIntent = fetcher.formData?.get('intent')
  // Mostra o resultado na hora, antes do servidor responder.
  const isDone = pendingIntent ? pendingIntent === 'pre-check-in' : done

  if (!isLoggedIn) {
    return (
      <Link to={loginUrl(`/events/${eventId}`)} className={UI_BUTTON_PRIMARY}>
        Entre para fazer o pré check-in
      </Link>
    )
  }

  return (
    <fetcher.Form
      method="post"
      action={`/events/${eventId}`}
      className="flex flex-wrap items-center gap-3"
    >
      <input
        type="hidden"
        name="intent"
        value={isDone ? 'cancel-pre-check-in' : 'pre-check-in'}
      />
      {isDone ? (
        <>
          <span className="bg-success/15 text-foreground inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
            <span aria-hidden>✓</span> Pré check-in feito
          </span>
          <button
            type="submit"
            className="text-foreground/60 hover:text-foreground text-sm underline underline-offset-2"
          >
            Cancelar
          </button>
        </>
      ) : (
        <button type="submit" className={UI_BUTTON_PRIMARY}>
          Fazer pré check-in
        </button>
      )}
      {!compact && !isDone && (
        <p className="text-foreground/60 w-full text-xs">
          Você recebe os avisos deste evento no site e por e-mail. Não conta
          como participação: o check-in continua sendo no dia.
        </p>
      )}
      {!compact && isDone && (
        <p className="text-foreground/60 w-full text-xs">
          Você vai receber os avisos deste evento. O check-in continua sendo no
          dia do evento.
        </p>
      )}
    </fetcher.Form>
  )
}
