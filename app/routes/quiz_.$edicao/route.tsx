import { data, Form, Link, redirect, useNavigation } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
  UI_PAGE_TITLE,
} from '~/components/ui/ui-styles'
import { loginUrl } from '~/lib/login-redirect'
import {
  formatDuration,
  loadAttempt,
  startAttempt,
} from '~/lib/quiz/quiz-attempt.server'
import { findQuizEdition } from '~/lib/quiz/quiz-editions'
import { isQuizReady, loadQuiz } from '~/lib/quiz/quiz-store.server'

export function meta({ data }: Route.MetaArgs) {
  return [{ title: `${data?.title ?? 'Quiz Night'} | Mazeps` }]
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) return redirect('/quiz')
  // Só joga quem está logado (uma partida por perfil, para o ranking).
  if (!context.currentUser) {
    return redirect(loginUrl(`/quiz/${edition.edition}`))
  }
  const quiz = await loadQuiz(context.prisma, edition.edition)
  if (!quiz || !isQuizReady(quiz)) return redirect('/quiz')
  const attempt = await loadAttempt(
    context.prisma,
    edition.edition,
    context.currentUser.id,
  )
  const categories = quiz.content.categories.map((category) => ({
    name: category.name,
    questions: category.questions.length,
  }))
  const maxScore = categories.reduce((sum, c) => sum + c.questions * 2, 0)
  return {
    edition: edition.edition,
    title: edition.title,
    year: edition.year,
    categories,
    maxScore,
    attempt: attempt
      ? {
          done: attempt.done,
          finished: Boolean(attempt.finishedAt),
          score: attempt.score,
          maxScore: attempt.maxScore,
          duration: attempt.durationMs
            ? formatDuration(attempt.durationMs)
            : null,
        }
      : null,
  }
}

/** "Começar": cria a partida (uma por perfil) e vai para a categoria 1. */
export async function action({ params, context }: Route.ActionArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) throw data('Quiz não encontrado', { status: 404 })
  if (!context.currentUser) {
    return redirect(loginUrl(`/quiz/${edition.edition}`))
  }
  const quiz = await loadQuiz(context.prisma, edition.edition)
  if (!quiz || !isQuizReady(quiz)) return redirect('/quiz')
  await startAttempt(context.prisma, edition.edition, context.currentUser.id)
  const attempt = await loadAttempt(
    context.prisma,
    edition.edition,
    context.currentUser.id,
  )
  if (attempt?.finishedAt) {
    return redirect(`/quiz/${edition.edition}/resultado`)
  }
  return redirect(`/quiz/${edition.edition}/${(attempt?.done ?? 0) + 1}`)
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { edition, title, year, categories, maxScore, attempt } = loaderData
  const navigation = useNavigation()
  const busy = navigation.state !== 'idle'

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/quiz" />
      <header className="mb-6 text-center">
        <p className={UI_EYEBROW}>Quiz Night</p>
        <h1 className={UI_PAGE_TITLE}>{title}</h1>
        {year && (
          <p className="text-foreground/60 mt-1 text-sm font-semibold">
            Edição de {year}
          </p>
        )}
      </header>

      {attempt?.finished ? (
        <section className={`${UI_CARD} space-y-4 p-6 text-center`}>
          <p className={UI_EYEBROW}>Você já jogou esta edição</p>
          <p className="font-brand text-6xl tracking-wide">
            {attempt.score}
            <span className="text-foreground/40 text-3xl">
              /{attempt.maxScore}
            </span>
          </p>
          {attempt.duration && (
            <p className="text-foreground/60 text-sm">
              Tempo: {attempt.duration}
            </p>
          )}
          <p className="text-foreground/70 text-sm">
            Só é permitido um envio por perfil.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to={`/quiz/${edition}/ranking`} className={UI_BUTTON_PRIMARY}>
              🏆 Ver o ranking
            </Link>
            <Link to={`/quiz/${edition}/resultado`} className={UI_BUTTON_GHOST}>
              Meu resultado
            </Link>
          </div>
        </section>
      ) : (
        <section className={`${UI_CARD} space-y-5 p-6`}>
          <div>
            <h2 className="text-lg font-black">Como funciona</h2>
            <ul className="text-foreground/80 mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>
                São {categories.length} categorias, uma por página. Responda e
                clique em <strong>Próximo</strong>.
              </li>
              <li>
                Depois de confirmar uma categoria, não dá para voltar nela.
              </li>
              <li>
                <strong>2 pontos</strong> por resposta certa e{' '}
                <strong>1 ponto</strong> por resposta incompleta. Acentos,
                maiúsculas e pequenos erros de digitação não contam contra você
                (menos onde a categoria avisar).
              </li>
              <li>Pontuação máxima: {maxScore} pontos.</li>
              <li>
                <strong>Só é permitido um envio por perfil.</strong> A pontuação
                entra no ranking; no empate, ganha quem terminou mais rápido (o
                tempo conta desde o "Começar").
              </li>
            </ul>
          </div>

          <ol className="grid gap-2 text-sm sm:grid-cols-3">
            {categories.map((category, index) => (
              <li
                key={index}
                className="bg-background/60 border-foreground/10 rounded-xl border px-3 py-2"
              >
                <span className="text-foreground/50 font-black">
                  {index + 1}.
                </span>{' '}
                <span className="font-semibold">{category.name}</span>
                <span className="text-foreground/50">
                  {' '}
                  · {category.questions}
                </span>
              </li>
            ))}
          </ol>

          <Form
            method="post"
            className="flex flex-wrap justify-center gap-3 pt-2"
          >
            <button type="submit" disabled={busy} className={UI_BUTTON_PRIMARY}>
              {attempt
                ? `Continuar (categoria ${attempt.done + 1})`
                : 'Começar'}
            </button>
            <Link to={`/quiz/${edition}/ranking`} className={UI_BUTTON_GHOST}>
              🏆 Ranking
            </Link>
          </Form>
        </section>
      )}
    </div>
  )
}
