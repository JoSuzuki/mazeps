import { Link, redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import SupporterNameDisplay from '~/components/supporter-name-display/supporter-name-display.component'
import {
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
  UI_PAGE_TITLE,
} from '~/components/ui/ui-styles'
import { formatDuration, loadRanking } from '~/lib/quiz/quiz-attempt.server'
import { findQuizEdition } from '~/lib/quiz/quiz-editions'

export function meta({ data }: Route.MetaArgs) {
  return [{ title: `Ranking · ${data?.title ?? 'Quiz Night'} | Mazeps` }]
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition) return redirect('/quiz')
  const ranking = await loadRanking(context.prisma, edition.edition)
  return {
    edition: edition.edition,
    title: edition.title,
    open: edition.open,
    currentUserId: context.currentUser?.id ?? null,
    rows: ranking.map((row) => ({
      userId: row.userId,
      nickname: row.nickname,
      isSupporter: row.isSupporter,
      score: row.score,
      maxScore: row.maxScore,
      duration: formatDuration(row.durationMs),
    })),
  }
}

const MEDAL = ['🥇', '🥈', '🥉']

export default function Route({ loaderData }: Route.ComponentProps) {
  const { edition, title, open, currentUserId, rows } = loaderData
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/quiz" />
      <header className="mb-6 text-center">
        <p className={UI_EYEBROW}>{title}</p>
        <h1 className={UI_PAGE_TITLE}>Ranking</h1>
        <p className="text-foreground/60 mt-2 text-sm">
          Maior pontuação primeiro. No empate, quem terminou mais rápido.
        </p>
      </header>

      {rows.length === 0 ? (
        <div className={`${UI_CARD} p-6 text-center`}>
          <p className="text-foreground/70">
            Ninguém terminou esta edição ainda.
          </p>
          {open && (
            <Link
              to={`/quiz/${edition}`}
              className={`${UI_BUTTON_PRIMARY} mt-4`}
            >
              Seja a primeira pessoa
            </Link>
          )}
        </div>
      ) : (
        <ol
          className={`${UI_CARD} divide-foreground/10 divide-y overflow-hidden`}
        >
          {rows.map((row, index) => {
            const isMe = row.userId === currentUserId
            return (
              <li
                key={row.userId}
                className={`flex items-center gap-3 px-4 py-3 ${
                  isMe ? 'bg-primary/10' : ''
                }`}
              >
                <span className="w-9 shrink-0 text-center text-lg font-black">
                  {MEDAL[index] ?? `${index + 1}º`}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">
                  <SupporterNameDisplay
                    name={`@${row.nickname}`}
                    isSupporter={row.isSupporter}
                    className="min-w-0 truncate"
                    nameClassName="truncate"
                  />
                </span>
                {isMe && (
                  <span className="text-foreground/60 shrink-0 text-xs font-semibold">
                    você
                  </span>
                )}
                <span className="text-foreground/50 shrink-0 text-xs">
                  {row.duration}
                </span>
                <span className="w-16 shrink-0 text-right font-black">
                  {row.score}
                  <span className="text-foreground/40 text-xs font-semibold">
                    /{row.maxScore}
                  </span>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
