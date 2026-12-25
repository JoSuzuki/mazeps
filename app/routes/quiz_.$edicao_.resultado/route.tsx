import { Link, redirect } from 'react-router'
import type {Route} from './+types/route';
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
} from '~/components/ui/ui-styles'
import { loginUrl } from '~/lib/login-redirect'
import {
  formatDuration,
  loadAttempt,
  loadRanking,
} from '~/lib/quiz/quiz-attempt.server'
import { findQuizEdition } from '~/lib/quiz/quiz-editions'

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `Resultado · ${data?.title ?? 'Quiz Night'} | Mazeps` },
    { name: 'robots', content: 'noindex' },
  ]
}

/** Só a pontuação (o gabarito e o certo/errado por pergunta não aparecem). */
export async function loader({ params, context }: Route.LoaderArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) return redirect('/quiz')
  if (!context.currentUser) {
    return redirect(loginUrl(`/quiz/${edition.edition}`))
  }
  const attempt = await loadAttempt(
    context.prisma,
    edition.edition,
    context.currentUser.id,
  )
  if (!attempt?.finishedAt) return redirect(`/quiz/${edition.edition}`)
  const ranking = await loadRanking(context.prisma, edition.edition)
  const position =
    ranking.findIndex((row) => row.userId === context.currentUser!.id) + 1
  return {
    edition: edition.edition,
    title: edition.title,
    score: attempt.score ?? 0,
    maxScore: attempt.maxScore ?? 0,
    correct: attempt.correct ?? 0,
    partial: attempt.partial ?? 0,
    duration: formatDuration(attempt.durationMs ?? 0),
    categories: attempt.categoryScores ?? [],
    position: position > 0 ? position : null,
    players: ranking.length,
  }
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const {
    edition,
    title,
    score,
    maxScore,
    correct,
    partial,
    duration,
    categories,
    position,
    players,
  } = loaderData
  const percent = Math.round((score / Math.max(1, maxScore)) * 100)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/quiz" />
      <header className="mb-6 text-center">
        <p className={UI_EYEBROW}>{title} · Resultado</p>
        <p className="font-brand mt-2 text-6xl tracking-wide sm:text-7xl">
          {score}
          <span className="text-foreground/40 text-3xl sm:text-4xl">
            /{maxScore}
          </span>
        </p>
        <p className="text-foreground/70 mt-2 text-sm">
          {percent}% · {correct} {correct === 1 ? 'certa' : 'certas'} ·{' '}
          {partial} {partial === 1 ? 'incompleta' : 'incompletas'} · {duration}
        </p>
        {position && (
          <p className="mt-3 text-lg font-black">
            🏆 {position}º lugar{' '}
            <span className="text-foreground/60 text-sm font-semibold">
              de {players}
            </span>
          </p>
        )}
      </header>

      <ul className="space-y-3">
        {categories.map((category) => (
          <li key={category.number} className={`${UI_CARD} p-4`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-semibold">
                <span className="text-foreground/50">{category.number}.</span>{' '}
                {category.name}
              </p>
              <p className="shrink-0 font-black">
                {category.score}
                <span className="text-foreground/40 font-semibold">
                  /{category.maxScore}
                </span>
              </p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/quiz" className={UI_BUTTON_GHOST}>
          Voltar ao Quiz Night
        </Link>
        <Link to={`/quiz/${edition}/ranking`} className={UI_BUTTON_PRIMARY}>
          🏆 Ver o ranking
        </Link>
      </div>
    </div>
  )
}
