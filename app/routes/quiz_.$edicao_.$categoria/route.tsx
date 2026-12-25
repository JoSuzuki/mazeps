import { useEffect, useRef, useState } from 'react'
import { data, redirect, useNavigation, useSubmit } from 'react-router'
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
import {
  finishAttempt,
  loadAttempt,
  saveCategoryAnswers,
} from '~/lib/quiz/quiz-attempt.server'
import { publicCategory } from '~/lib/quiz/quiz-content.server'
import { findQuizEdition } from '~/lib/quiz/quiz-editions'
import type { QuizAnswer } from '~/lib/quiz/quiz-editions'
import {
  clearQuizDraft,
  readQuizDraft,
  writeQuizDraft,
} from '~/lib/quiz/quiz-progress'
import { gradeQuiz } from '~/lib/quiz/quiz-result.server'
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

/** Confere edição, login e a partida; devolve para onde ir se não for aqui. */
async function loadContext({
  params,
  context,
}: Pick<Route.LoaderArgs, 'params' | 'context'>) {
  const edition = findQuizEdition(params.edicao)
  if (!edition?.open) return { go: '/quiz' as const }
  if (!context.currentUser) {
    return { go: loginUrl(`/quiz/${edition.edition}`) }
  }
  const quiz = await loadQuiz(context.prisma, edition.edition)
  if (!quiz || !isQuizReady(quiz)) return { go: '/quiz' }
  const attempt = await loadAttempt(
    context.prisma,
    edition.edition,
    context.currentUser.id,
  )
  const base = `/quiz/${edition.edition}`
  if (!attempt) return { go: base }
  if (attempt.finishedAt) return { go: `${base}/resultado` }
  const number = Number(params.categoria)
  // Só a categoria da vez: não dá para pular nem voltar.
  if (number !== attempt.done + 1) return { go: `${base}/${attempt.done + 1}` }
  return { edition, quiz, attempt, number, userId: context.currentUser.id }
}

/** Uma categoria por página, sem o gabarito. */
export async function loader(args: Route.LoaderArgs) {
  const ctx = await loadContext(args)
  if ('go' in ctx) return redirect(ctx.go)
  const { edition, quiz, number } = ctx
  const category = publicCategory(quiz.content, quiz.media, number - 1)
  if (!category) return redirect(`/quiz/${edition.edition}`)
  return {
    edition: edition.edition,
    title: edition.title,
    total: quiz.content.categories.length,
    category,
  }
}

/** Confirma a categoria; na última, corrige tudo e guarda a nota. */
export async function action(args: Route.ActionArgs) {
  const ctx = await loadContext(args)
  if ('go' in ctx) return redirect(ctx.go)
  const { edition, quiz, number, userId } = ctx
  const category = quiz.content.categories[number - 1]
  const formData = await args.request.formData()
  let raw: unknown
  try {
    raw = JSON.parse(String(formData.get('answers') ?? '[]'))
  } catch {
    throw data('Respostas inválidas', { status: 400 })
  }
  const list = Array.isArray(raw) ? raw : []
  const answers: QuizAnswer[] = category.questions.map((question, q) => {
    const value: unknown = list[q]
    if (question.fields?.length) {
      const parts = Array.isArray(value) ? value : []
      return question.fields.map((_, f) =>
        typeof parts[f] === 'string' ? parts[f].slice(0, 300) : '',
      )
    }
    return typeof value === 'string' ? value.slice(0, 300) : ''
  })

  const saved = await saveCategoryAnswers(
    args.context.prisma,
    edition.edition,
    userId,
    number - 1,
    answers,
  )
  const base = `/quiz/${edition.edition}`
  if (!saved) return redirect(base)
  if (saved.done < quiz.content.categories.length) {
    return redirect(`${base}/${saved.done + 1}`)
  }
  const result = gradeQuiz(quiz.content, saved.answers)
  await finishAttempt(
    args.context.prisma,
    edition.edition,
    userId,
    result,
    saved.startedAt,
  )
  return redirect(`${base}/resultado`)
}

export default function Route({ loaderData }: Route.ComponentProps) {
  const { edition, title, total, category } = loaderData
  const submit = useSubmit()
  const navigation = useNavigation()
  const sending = navigation.state !== 'idle'
  const isLast = category.number === total
  const emptyAnswers = (): QuizAnswer[] =>
    category.questions.map((question) =>
      question.fields ? question.fields.map(() => '') : '',
    )
  const [answers, setAnswers] = useState<QuizAnswer[]>(emptyAnswers)
  const dialogRef = useRef<HTMLDialogElement>(null)

  // Recupera o rascunho desta categoria (se a página foi recarregada).
  useEffect(() => {
    const saved = readQuizDraft(edition, category.number) ?? []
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
    // A página rola dentro do <main> do layout (não na janela): volta ao topo.
    document.querySelector('main')?.scrollTo({ top: 0 })
    window.scrollTo({ top: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edition, category.number])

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
      writeQuizDraft(edition, category.number, next)
      return next
    })
  }

  const isBlank = (answer: QuizAnswer | undefined) =>
    Array.isArray(answer)
      ? answer.every((part) => !part.trim())
      : !(answer ?? '').trim()
  const blanks = answers.filter(isBlank).length

  const confirm = () => {
    dialogRef.current?.close()
    clearQuizDraft(edition, category.number)
    void submit({ answers: JSON.stringify(answers) }, { method: 'post' })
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
        className={`space-y-4 ${sending ? 'pointer-events-none opacity-50' : ''}`}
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
                  const current = answers[index]
                  const value = Array.isArray(current) ? (current[f] ?? '') : ''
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
          <button
            type="submit"
            disabled={sending}
            className={UI_BUTTON_PRIMARY}
          >
            {sending
              ? 'Enviando…'
              : isLast
                ? 'Finalizar e ver pontuação'
                : 'Próximo →'}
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
    </div>
  )
}
