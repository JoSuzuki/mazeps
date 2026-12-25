import { useEffect, useState } from 'react'
import { Link, redirect, useNavigate } from 'react-router'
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
import { findQuizEdition } from '~/lib/quiz/quiz-editions'
import { clearQuizProgress, readQuizProgress } from '~/lib/quiz/quiz-progress'
import { isQuizReady, loadQuiz } from '~/lib/quiz/quiz-store.server'

export function meta({ data }: Route.MetaArgs) {
  return [{ title: `${data?.title ?? 'Quiz Night'} | Mazeps` }]
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) return redirect('/quiz')
  // Só joga quem está logado (para o ranking que vem depois).
  if (!context.currentUser)
    return redirect(loginUrl(`/quiz/${edition.edition}`))
  const quiz = await loadQuiz(context.prisma, edition.edition)
  if (!quiz || !isQuizReady(quiz)) return redirect('/quiz')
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
  }
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { edition, title, year, categories, maxScore } = loaderData
  const navigate = useNavigate()
  const [resumeAt, setResumeAt] = useState(0)

  useEffect(() => {
    const progress = readQuizProgress(edition)
    setResumeAt(progress.done > 0 ? progress.done + 1 : 0)
  }, [edition])

  const start = () => {
    clearQuizProgress(edition)
    void navigate(`/quiz/${edition}/1`)
  }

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

      <section className={`${UI_CARD} space-y-5 p-6`}>
        <div>
          <h2 className="text-lg font-black">Como funciona</h2>
          <ul className="text-foreground/80 mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>
              São {categories.length} categorias, uma por página. Responda e
              clique em <strong>Próximo</strong>.
            </li>
            <li>Depois de confirmar uma categoria, não dá para voltar nela.</li>
            <li>
              No final, as respostas são corrigidas: <strong>2 pontos</strong>{' '}
              por resposta certa e <strong>1 ponto</strong> por resposta
              incompleta. Acentos, maiúsculas e pequenos erros de digitação não
              contam contra você.
            </li>
            <li>Pontuação máxima: {maxScore} pontos.</li>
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

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {resumeAt > 0 && resumeAt <= categories.length ? (
            <>
              <Link
                to={`/quiz/${edition}/${resumeAt}`}
                className={UI_BUTTON_PRIMARY}
              >
                Continuar (categoria {resumeAt})
              </Link>
              <button type="button" onClick={start} className={UI_BUTTON_GHOST}>
                Recomeçar do zero
              </button>
            </>
          ) : (
            <button type="button" onClick={start} className={UI_BUTTON_PRIMARY}>
              Começar
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
