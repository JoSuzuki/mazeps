import { useEffect, useState } from 'react'
import { data, Link, redirect } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
} from '~/components/ui/ui-styles'
import {
  findQuizEdition,
  quizStorageKey,
  type QuizResult,
  type QuizVerdict,
} from '~/lib/quiz/quiz-editions'
import { clearQuizProgress } from '~/lib/quiz/quiz-progress'
import { gradeQuiz } from '~/lib/quiz/quiz-result.server'
import { isQuizReady, loadQuiz } from '~/lib/quiz/quiz-store.server'

export function meta({ data }: Route.MetaArgs) {
  return [
    { title: `Resultado · ${data?.title ?? 'Quiz Night'} | Mazeps` },
    { name: 'robots', content: 'noindex' },
  ]
}

export async function loader({ params }: Route.LoaderArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) return redirect('/quiz')
  return { edition: edition.edition, title: edition.title }
}

/** Corrige no servidor (o gabarito nunca vai para o navegador). */
export async function action({ params, request, context }: Route.ActionArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) throw data('Quiz não encontrado', { status: 404 })
  const quiz = await loadQuiz(context.prisma, edition.edition)
  if (!quiz || !isQuizReady(quiz)) {
    throw data('Quiz não encontrado', { status: 404 })
  }
  const formData = await request.formData()
  const raw = String(formData.get('answers') ?? '[]')
  if (raw.length > 200_000)
    throw data('Respostas grandes demais', { status: 413 })
  let answers: unknown
  try {
    answers = JSON.parse(raw)
  } catch {
    throw data('Respostas inválidas', { status: 400 })
  }
  return { result: gradeQuiz(quiz.content, answers) }
}

const VERDICT_LABEL: Record<QuizVerdict, string> = {
  correct: 'Certa',
  partial: 'Incompleta',
  wrong: 'Errada',
  blank: 'Em branco',
}

const VERDICT_STYLE: Record<QuizVerdict, string> = {
  correct: 'bg-success text-ink',
  partial: 'bg-warning text-ink',
  wrong: 'bg-error/80 text-background',
  blank: 'bg-foreground/10 text-foreground/60',
}

const VERDICT_SYMBOL: Record<QuizVerdict, string> = {
  correct: '✓',
  partial: '½',
  wrong: '✗',
  blank: '–',
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { edition, title } = loaderData
  const resultKey = `${quizStorageKey(edition)}-resultado`
  const [result, setResult] = useState<QuizResult | null>(
    actionData?.result ?? null,
  )

  // Guarda o resultado na aba (recarregar não perde) e encerra a partida.
  useEffect(() => {
    try {
      if (actionData?.result) {
        window.sessionStorage.setItem(
          resultKey,
          JSON.stringify(actionData.result),
        )
        clearQuizProgress(edition)
        setResult(actionData.result)
      } else if (!result) {
        const saved = window.sessionStorage.getItem(resultKey)
        if (saved) setResult(JSON.parse(saved) as QuizResult)
      }
    } catch {
      // sem armazenamento: mostra só o que veio agora
    }
  }, [actionData, edition, resultKey, result])

  if (!result) {
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
        <BackButtonPortal to={`/quiz/${edition}`} />
        <p className="text-foreground/70">Nenhum resultado por aqui ainda.</p>
        <Link to={`/quiz/${edition}`} className={`${UI_BUTTON_PRIMARY} mt-6`}>
          Ir para o {title}
        </Link>
      </div>
    )
  }

  const percent = Math.round(
    (result.score / Math.max(1, result.maxScore)) * 100,
  )

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/quiz" />
      <header className="mb-6 text-center">
        <p className={UI_EYEBROW}>{title} · Resultado</p>
        <p className="font-brand mt-2 text-6xl tracking-wide sm:text-7xl">
          {result.score}
          <span className="text-foreground/40 text-3xl sm:text-4xl">
            /{result.maxScore}
          </span>
        </p>
        <p className="text-foreground/70 mt-2 text-sm">
          {percent}% · {result.correct}{' '}
          {result.correct === 1 ? 'certa' : 'certas'} · {result.partial}{' '}
          {result.partial === 1 ? 'incompleta' : 'incompletas'}
        </p>
      </header>

      <ul className="space-y-3">
        {result.categories.map((category) => (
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
            <ol className="mt-3 flex flex-wrap gap-1.5">
              {category.verdicts.map((verdict, index) => (
                <li
                  key={index}
                  title={`Pergunta ${index + 1}: ${VERDICT_LABEL[verdict]}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-black ${VERDICT_STYLE[verdict]}`}
                >
                  <span aria-hidden="true">{VERDICT_SYMBOL[verdict]}</span>
                  <span className="sr-only">
                    Pergunta {index + 1}: {VERDICT_LABEL[verdict]}
                  </span>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ul>

      <p className="text-foreground/60 mt-4 text-center text-xs">
        ✓ certa (2 pontos) · ½ incompleta (1 ponto) · ✗ errada · – em branco
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/quiz" className={UI_BUTTON_GHOST}>
          Voltar ao Quiz Night
        </Link>
        <Link
          to={`/quiz/${edition}`}
          onClick={() => {
            try {
              window.sessionStorage.removeItem(resultKey)
            } catch {
              // ignora
            }
          }}
          className={UI_BUTTON_PRIMARY}
        >
          Jogar de novo
        </Link>
      </div>
    </div>
  )
}
