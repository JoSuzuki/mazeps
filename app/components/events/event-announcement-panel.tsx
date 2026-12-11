import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD_ITEM,
  UI_INPUT,
} from '~/components/ui/ui-styles'

const MAX_LENGTH = 2000

type PreCheckIn = { nickname: string; emailOptOut: boolean }
type Announcement = {
  id: number
  createdAt: string | Date
  message: string
  notifiedCount: number
  emailCount: number
  sentBy: string | null
}

type ActionResult =
  | {
      announcement: 'sent'
      notified: number
      emailed: number
      emailError?: string
    }
  | { announcement: 'error'; error: string }

const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

/**
 * Só para admins, na página do evento: quem fez pré check-in e uma caixa
 * para mandar um aviso para todos de uma vez (no site e por e-mail).
 */
export default function EventAnnouncementPanel({
  eventId,
  preCheckIns,
  announcements,
}: {
  eventId: number
  preCheckIns: PreCheckIn[]
  announcements: Announcement[]
}) {
  const fetcher = useFetcher<ActionResult>()
  const [message, setMessage] = useState('')
  const [confirming, setConfirming] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const sending = fetcher.state !== 'idle'
  const result = fetcher.data

  const recipients = preCheckIns.filter((item) => !item.emailOptOut).length
  const optedOut = preCheckIns.length - recipients

  useEffect(() => {
    if (result?.announcement === 'sent') {
      setMessage('')
      setConfirming(false)
    }
    if (result?.announcement === 'error') setConfirming(false)
  }, [result])

  return (
    <section className="border-accent/50 bg-background/60 mb-8 rounded-2xl border-2 border-dashed p-6 shadow-sm">
      <h2 className="text-foreground/60 mb-1 text-xs font-semibold tracking-[0.2em] uppercase">
        Pré check-ins · só admins veem
      </h2>
      <p className="mb-4 text-3xl font-black">
        {preCheckIns.length}{' '}
        <span className="text-foreground/60 text-base font-medium">
          {preCheckIns.length === 1 ? 'pessoa' : 'pessoas'}
          {optedOut > 0 &&
            ` · ${optedOut} não ${optedOut === 1 ? 'quer' : 'querem'} mais avisos`}
        </span>
      </p>

      {preCheckIns.length > 0 && (
        <details className="mb-6">
          <summary className="text-foreground/70 cursor-pointer text-sm font-medium">
            Ver quem fez
          </summary>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {preCheckIns.map((item) => (
              <li
                key={item.nickname}
                className={`${UI_CARD_ITEM} px-2.5 py-0.5 text-xs ${item.emailOptOut ? 'text-foreground/45 line-through' : ''}`}
                title={item.emailOptOut ? 'Não quer mais avisos' : undefined}
              >
                @{item.nickname}
              </li>
            ))}
          </ul>
        </details>
      )}

      <fetcher.Form ref={formRef} method="post" action={`/events/${eventId}`}>
        <input type="hidden" name="intent" value="send-announcement" />
        <label
          htmlFor="announcement-message"
          className="mb-2 block text-sm font-semibold"
        >
          Enviar aviso para quem fez pré check-in
        </label>
        <textarea
          id="announcement-message"
          name="message"
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            setConfirming(false)
          }}
          maxLength={MAX_LENGTH}
          rows={5}
          placeholder="Ex.: O local mudou! Agora vai ser no Studio X, mesmo horário."
          className={`${UI_INPUT} w-full resize-y`}
          disabled={sending}
        />
        <p className="text-foreground/50 mt-1 text-right text-xs">
          {message.length}/{MAX_LENGTH}
        </p>

        {result?.announcement === 'error' && (
          <p className="text-error mt-2 text-sm font-medium">{result.error}</p>
        )}
        {result?.announcement === 'sent' && (
          <p className="mt-2 text-sm font-medium">
            ✓ Aviso enviado para {result.notified}{' '}
            {result.notified === 1 ? 'pessoa' : 'pessoas'} no site e{' '}
            {result.emailed} por e-mail.
            {result.emailError && (
              <span className="text-error block">
                Alguns e-mails falharam: {result.emailError}
              </span>
            )}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          {!confirming ? (
            <button
              type="button"
              className={UI_BUTTON_PRIMARY}
              disabled={!message.trim() || recipients === 0 || sending}
              onClick={() => setConfirming(true)}
            >
              Enviar aos pré check-ins
            </button>
          ) : (
            <>
              <span className="text-sm font-semibold">
                Enviar para {recipients}{' '}
                {recipients === 1 ? 'pessoa' : 'pessoas'}?
              </span>
              <button
                type="submit"
                className={UI_BUTTON_PRIMARY}
                disabled={sending}
              >
                {sending ? 'Enviando…' : 'Sim, enviar'}
              </button>
              <button
                type="button"
                className={UI_BUTTON_GHOST}
                disabled={sending}
                onClick={() => setConfirming(false)}
              >
                Voltar
              </button>
            </>
          )}
        </div>
        <p className="text-foreground/55 mt-3 text-xs">
          Cada pessoa recebe um aviso no site e um e-mail individual, com a
          assinatura do Mazeps e o link “Não quero mais avisos deste evento”.
        </p>
      </fetcher.Form>

      {announcements.length > 0 && (
        <div className="mt-6">
          <h3 className="text-foreground/60 mb-2 text-xs font-semibold tracking-[0.2em] uppercase">
            Avisos enviados
          </h3>
          <ul className="space-y-2">
            {announcements.map((item) => (
              <li key={item.id} className={`${UI_CARD_ITEM} p-3 text-sm`}>
                <p className="text-foreground/55 mb-1 text-xs">
                  {dateTimeFormat.format(new Date(item.createdAt))}
                  {item.sentBy && ` · por @${item.sentBy}`} ·{' '}
                  {item.notifiedCount} no site · {item.emailCount} por e-mail
                </p>
                <p className="line-clamp-3 whitespace-pre-line">
                  {item.message}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
