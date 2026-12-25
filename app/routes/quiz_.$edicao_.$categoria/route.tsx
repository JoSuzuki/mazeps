import { useEffect, useRef, useState } from 'react'
import { Form, redirect, useNavigate } from 'react-router'
import type { Route } from './+types/route'
import QuizMediaView from '~/components/quiz/quiz-media'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
  UI_INPUT,
} from '~/components/ui/ui-styles'
import { loginUrl } from '~/lib/login-redirect'
import { publicCategory } from '~/lib/quiz/quiz-content.server'
import { findQuizEdition } from '~/lib/quiz/quiz-editions'
import type { QuizAnswer } from '~/lib/quiz/quiz-editions'
import { readQuizProgress, writeQuizProgress } from '~/lib/quiz/quiz-progress'
import { isQuizReady, loadQuiz } from '~/lib/quiz/quiz-store.server'

export function meta({ data }: Route.MetaArgs) {
  return [
    {
      title: data
        ? `${data.category.name} · ${data.title} | Mazeps`
        : 'Quiz Night | Mazeps',
    },
    { name: 'robots', content: 'noindex' },
  ]
}

/** Uma categoria por página, sem o gabarito. */
export async function loader({ params, context }: Route.LoaderArgs) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) return redirect('/quiz')
  if (!context.currentUser)
    return redirect(loginUrl(`/quiz/${edition.edition}`))
  const quiz = await loadQuiz(context.prisma, edition.edition)
  if (!quiz || !isQuizReady(quiz)) return redirect('/quiz')
  const number = Number(params.categoria)
  const total = quiz.content.categories.length
  if (!Number.isInteger(number) || number < 1 || number > total) {
    return redirect(`/quiz/${edition.edition}`)
  }
  const category = publicCategory(quiz.content, quiz.media, number - 1)
  if (!category) return redirect(`/quiz/${edition.edition}`)
  return { edition: edition.edition, title: edition.title, total, category }
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { edition, title, total, category } = loaderData
  const navigate = useNavigate()
  const isLast = category.number === total
  const count = category.questions.length
  const emptyAnswers = (): QuizAnswer[] =>
    category.questions.map((question) =>
      question.fields ? question.fields.map(() => '') : '',
    )
  const [answers, setAnswers] = useState<QuizAnswer[]>(emptyAnswers)
  const [ready, setReady] = useState(false)
  const [allAnswers, setAllAnswers] = useState<QuizAnswer[][]>([])
  const dialogRef = useRef<HTMLDialogElement>(null)
  const finishFormRef = useRef<HTMLFormElement>(null)

  // Não deixa pular categorias nem voltar nas já confirmadas.
  useEffect(() => {
    const progress = readQuizProgress(edition)
    const current = progress.done + 1
    if (category.number !== current) {
      void navigate(
        current > total ? `/quiz/${edition}` : `/quiz/${edition}/${current}`,
        { replace: true },
      )
      return
    }
    const saved = progress.answers[category.number - 1] ?? []
    setAnswers(
      category.questions.map((question, i) => {
        const value = saved[i]
        if (question.fields) {
          const list = Array.isArray(value) ? value : []
          return question.fields.map((_, f) => String(list[f] ?? ''))
        }
        return typeof value === 'string' ? value : ''
      }),
    )
    setReady(true)
    window.scrollTo({ top: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edition, category.number, count, total, navigate])

  // Rascunho: guarda enquanto digita (recarregar a página não perde nada).
  const update = (index: number, value: string, field?: number) => {
    setAnswers((current) => {
      const next = [...current]
      if (field === undefined) {
        next[index] = value
      } else {
        const parts = Array.isArray(next[index]) ? [...next[index]] : []
        parts[field] = value
        next[index] = parts
      }
      const progress = readQuizProgress(edition)
      const all = [...progress.answers]
      all[category.number - 1] = next
      writeQuizProgress(edition, { ...progress, answers: all })
      return next
    })
  }

  const isBlank = (answer: QuizAnswer | undefined) =>
    Array.isArray(answer)
      ? answer.every((part) => !part.trim())
      : !(answer ?? '').trim()
  const blanks = answers.filter(isBlank).length

  const confirm = () => {
    const progress = readQuizProgress(edition)
    const all = [...progress.answers]
    all[category.number - 1] = answers
    writeQuizProgress(edition, { answers: all, done: category.number })
    dialogRef.current?.close()
    if (isLast) {
      setAllAnswers(all)
      // Envia tudo para o servidor corrigir.
      requestAnimationFrame(() => finishFormRef.current?.requestSubmit())
    } else {
      void navigate(`/quiz/${edition}/${category.number + 1}`)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <header className="mb-6 text-center">
        <p className={UI_EYEBROW}>
          {title} · Categoria {category.number} de {total}
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight uppercase sm:text-4xl">
          {category.name}
        </h1>
        <div
          className="bg-foreground/10 mx-auto mt-4 h-1.5 max-w-xs overflow-hidden rounded-full"
          aria-hidden="true"
        >
          <div
            className="bg-primary h-full rounded-full"
            style={{ width: `${((category.number - 1) / total) * 100}%` }}
          />
        </div>
        {category.description && (
          <p className="text-foreground/70 mt-4 text-sm whitespace-pre-line">
            {category.description}
          </p>
        )}
      </header>

      {category.media.length > 0 && (
        <div className="mb-6">
          <QuizMediaView media={category.media} />
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          dialogRef.current?.showModal()
        }}
        className={`space-y-4 ${ready ? '' : 'pointer-events-none opacity-50'}`}
      >
        {category.questions.map((question, index) => (
          <section
            key={question.number}
            className={`${UI_CARD} space-y-3 p-4 sm:p-5`}
          >
            <div className="flex gap-3">
              <span className="bg-primary/15 text-foreground flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black">
                {question.number}
              </span>
              {question.text && (
                <p className="pt-1 font-semibold whitespace-pre-line">
                  {question.text}
                </p>
              )}
            </div>
            <QuizMediaView media={question.media} />
            {question.fields ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {question.fields.map((field, f) => {
                  const id = `resposta-${index}-${f}`
                  const value = Array.isArray(answers[index])
                    ? ((answers[index] as string[])[f] ?? '')
                    : ''
                  return (
                    <div key={f}>
                      <label
                        htmlFor={id}
                        className="text-foreground/70 mb-1 block text-xs font-semibold"
                      >
                        {field.label}
                      </label>
                      {field.options ? (
                        <select
                          id={id}
                          value={value}
                          onChange={(event) =>
                            update(index, event.target.value, f)
                          }
                          className={UI_INPUT}
                        >
                          <option value="">Escolha…</option>
                          {field.options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={id}
                          type="text"
                          autoComplete="off"
                          maxLength={300}
                          value={value}
                          onChange={(event) =>
                            update(index, event.target.value, f)
                          }
                          placeholder={field.label}
                          className={UI_INPUT}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <>
                <label className="sr-only" htmlFor={`resposta-${index}`}>
                  Resposta da pergunta {question.number}
                </label>
                <input
                  id={`resposta-${index}`}
                  type="text"
                  autoComplete="off"
                  maxLength={300}
                  value={
                    typeof answers[index] === 'string' ? answers[index] : ''
                  }
                  onChange={(event) => update(index, event.target.value)}
                  placeholder="Sua resposta"
                  className={UI_INPUT}
                />
              </>
            )}
          </section>
        ))}

        <div className="flex justify-end pt-2">
          <button type="submit" className={UI_BUTTON_PRIMARY}>
            {isLast ? 'Finalizar e ver pontuação' : 'Próximo →'}
          </button>
        </div>
      </form>

      <dialog
        ref={dialogRef}
        className="bg-surface text-foreground m-auto w-[min(92vw,26rem)] rounded-2xl p-6 backdrop:bg-black/50"
      >
        <h2 className="text-lg font-black">
          {isLast ? 'Finalizar o quiz?' : 'Ir para a próxima categoria?'}
        </h2>
        <p className="text-foreground/75 mt-2 text-sm">
          Depois de confirmar, não dá para voltar e mudar as respostas
          {isLast ? '.' : ' desta categoria.'}
          {blanks > 0 &&
            ` Você deixou ${blanks} ${blanks === 1 ? 'resposta' : 'respostas'} em branco.`}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={UI_BUTTON_GHOST}
          >
            Revisar
          </button>
          <button type="button" onClick={confirm} className={UI_BUTTON_PRIMARY}>
            Confirmar
          </button>
        </div>
      </dialog>

      {isLast && (
        <Form
          ref={finishFormRef}
          method="post"
          action={`/quiz/${edition}/resultado`}
          className="hidden"
        >
          <input
            type="hidden"
            name="answers"
            value={JSON.stringify(allAnswers)}
          />
        </Form>
      )}
    </div>
  )
}
