import { useState } from 'react'
import { Link, useFetcher } from 'react-router'
import { UI_CARD, UI_CARD_ITEM } from '~/components/ui/ui-styles'

export type NotificationItem = {
  id: number
  createdAt: string | Date
  title: string
  body: string
  link: string | null
  isNew: boolean
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
})

function BellIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

/**
 * Avisos dos eventos (no topo do perfil). Some quando não há nenhum.
 * Cada aviso tem um × para apagar; com mais de um, "Apagar todos".
 */
export default function NotificationsList({
  items,
}: {
  items: NotificationItem[]
}) {
  const fetcher = useFetcher()
  // Some na hora; o servidor apaga em seguida.
  const [hidden, setHidden] = useState<Set<number> | 'all'>(new Set())
  const visible =
    hidden === 'all' ? [] : items.filter((item) => !hidden.has(item.id))
  if (visible.length === 0) return null
  const newCount = visible.filter((item) => item.isNew).length

  const dismiss = (id: number) => {
    setHidden((current) =>
      current === 'all' ? current : new Set(current).add(id),
    )
    fetcher.submit(
      { _action: 'dismissNotification', id: String(id) },
      { method: 'post', action: '/profile' },
    )
  }
  const clearAll = () => {
    setHidden('all')
    fetcher.submit(
      { _action: 'clearNotifications' },
      { method: 'post', action: '/profile' },
    )
  }

  return (
    <section
      id="avisos"
      className={`${UI_CARD} mb-8 p-5 sm:p-6`}
      aria-labelledby="avisos-title"
    >
      <h2
        id="avisos-title"
        className="mb-4 flex items-center gap-2 text-lg font-black"
      >
        <BellIcon className="h-5 w-5" />
        Avisos
        {newCount > 0 && (
          <span className="bg-error text-background rounded-full px-2 py-0.5 text-xs font-bold">
            {newCount} {newCount === 1 ? 'novo' : 'novos'}
          </span>
        )}
        {visible.length > 1 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-foreground/60 hover:text-foreground ml-auto text-xs font-semibold underline-offset-2 hover:underline"
          >
            Apagar todos
          </button>
        )}
      </h2>
      <ul className="space-y-2">
        {visible.map((item) => {
          const content = (
            <>
              <p className="text-foreground/55 mb-1 flex items-center gap-2 text-xs">
                {item.isNew && (
                  <span
                    aria-label="Novo"
                    className="bg-error h-2 w-2 shrink-0 rounded-full"
                  />
                )}
                <span className="font-semibold">{item.title}</span> ·{' '}
                {dateFormat.format(new Date(item.createdAt))}
              </p>
              <p className="text-sm whitespace-pre-line">{item.body}</p>
            </>
          )
          return (
            <li key={item.id} className="relative">
              {item.link ? (
                <Link
                  to={item.link}
                  className={`${UI_CARD_ITEM} hover:border-foreground/30 block p-3 pr-10 transition-colors ${item.isNew ? 'border-foreground/30' : ''}`}
                >
                  {content}
                </Link>
              ) : (
                <div className={`${UI_CARD_ITEM} p-3 pr-10`}>{content}</div>
              )}
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label={`Apagar o aviso de ${item.title}`}
                title="Apagar aviso"
                className="text-foreground/50 hover:bg-foreground/10 hover:text-foreground absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full text-lg leading-none"
              >
                ×
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
