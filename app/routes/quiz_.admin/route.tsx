import { useState } from 'react'
import { data, Form, Link, redirect, useNavigation } from 'react-router'
import type { Route } from './+types/route'
import BackButtonPortal from '~/components/back-button-portal/back-button-portal.component'
import {
  UI_BUTTON_GHOST,
  UI_BUTTON_PRIMARY,
  UI_CARD,
  UI_EYEBROW,
  UI_FILE_INPUT,
  UI_INPUT,
} from '~/components/ui/ui-styles'
import { countFinished, deleteAttempt } from '~/lib/quiz/quiz-attempt.server'
import {
  mediaKey,
  missingMedia,
  parseQuizContent,
  quizTemplate,
  quizToFile,
} from '~/lib/quiz/quiz-content.server'
import type { QuizMediaMap } from '~/lib/quiz/quiz-content.server'
import { findQuizEdition, QUIZ_EDITIONS } from '~/lib/quiz/quiz-editions'
import {
  loadQuiz,
  saveQuizContent,
  saveQuizMedia,
} from '~/lib/quiz/quiz-store.server'
import {
  deleteQuizMediaFile,
  QUIZ_MEDIA_ACCEPT,
  saveQuizMediaFile,
} from '~/lib/quiz/quiz-upload.server'

export function meta() {
  return [
    { title: 'Enviar Quiz Night | Mazeps' },
    { name: 'robots', content: 'noindex' },
  ]
}

function editionFrom(request: Request) {
  const value = new URL(request.url).searchParams.get('edicao') ?? '1'
  return findQuizEdition(value) ?? QUIZ_EDITIONS[0]
}

/** Só o Admin+ envia perguntas, gabarito e arquivos. */
export async function loader({ request, context }: Route.LoaderArgs) {
  if (!context.currentUser) return redirect('/login')
  if (!context.currentUser.isOwner) return redirect('/quiz')
  const edition = editionFrom(request)
  const quiz = await loadQuiz(context.prisma, edition.edition)
  const categories = quiz?.content.categories ?? []
  return {
    editions: QUIZ_EDITIONS,
    edition,
    hasContent: categories.length > 0,
    summary: categories.map((category) => ({
      name: category.name,
      questions: category.questions.length,
    })),
    missing: quiz ? missingMedia(quiz.content, quiz.media) : [],
    media: Object.entries(quiz?.media ?? {}).map(([name, url]) => ({
      name,
      url,
    })),
    updatedAt: quiz?.updatedAt.toISOString() ?? null,
    template: JSON.stringify(quizTemplate(), null, 2),
    current: categories.length
      ? JSON.stringify(quizToFile(quiz!.content), null, 2)
      : null,
    accept: QUIZ_MEDIA_ACCEPT,
    players: await countFinished(context.prisma, edition.edition),
  }
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!context.currentUser?.isOwner)
    throw data('Sem permissão', { status: 403 })
  const edition = editionFrom(request)
  const formData = await request.formData()
  const intent = formData.get('intent')

  if (intent === 'content') {
    const file = formData.get('file')
    let raw = String(formData.get('json') ?? '').trim()
    if (file instanceof File && file.size > 0) {
      if (file.size > 2 * 1024 * 1024) {
        return { errors: ['O arquivo JSON passou de 2 MB.'] }
      }
      raw = (await file.text()).trim()
    }
    if (!raw) return { errors: ['Envie o arquivo .json ou cole o conteúdo.'] }
    let parsedJson: unknown
    try {
      parsedJson = JSON.parse(raw.replace(/^\uFEFF/, ''))
    } catch (error) {
      return {
        errors: [
          `O JSON tem um erro de formatação: ${(error as Error).message}`,
        ],
      }
    }
    const parsed = parseQuizContent(parsedJson)
    if (!parsed.ok) return { errors: parsed.errors }
    await saveQuizContent(context.prisma, edition.edition, parsed.content)
    return { message: 'Perguntas e gabarito salvos.' }
  }

  if (intent === 'media') {
    const quiz = await loadQuiz(context.prisma, edition.edition)
    const media: QuizMediaMap = { ...(quiz?.media ?? {}) }
    const files = formData
      .getAll('files')
      .filter((item): item is File => item instanceof File && item.size > 0)
    if (files.length === 0)
      return { errors: ['Escolha pelo menos um arquivo.'] }
    const errors: string[] = []
    let saved = 0
    for (const file of files) {
      try {
        const url = await saveQuizMediaFile(file, edition.edition)
        const key = mediaKey(file.name)
        if (media[key]) await deleteQuizMediaFile(media[key])
        media[key] = url
        saved++
      } catch (error) {
        errors.push((error as Error).message)
      }
    }
    await saveQuizMedia(context.prisma, edition.edition, media)
    return {
      message: saved ? `${saved} arquivo(s) enviado(s).` : undefined,
      errors: errors.length ? errors : undefined,
    }
  }

  if (intent === 'resetMyAttempt') {
    await deleteAttempt(context.prisma, edition.edition, context.currentUser.id)
    return { message: 'Sua partida foi apagada. Pode jogar de novo.' }
  }

  if (intent === 'removeMedia') {
    const quiz = await loadQuiz(context.prisma, edition.edition)
    const media: QuizMediaMap = { ...(quiz?.media ?? {}) }
    const key = mediaKey(String(formData.get('name') ?? ''))
    if (media[key]) {
      await deleteQuizMediaFile(media[key])
      delete media[key]
      await saveQuizMedia(context.prisma, edition.edition, media)
    }
    return { message: 'Arquivo apagado.' }
  }

  throw data('Ação inválida', { status: 400 })
}

function downloadJson(text: string, filename: string) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default function Route({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const {
    editions,
    edition,
    hasContent,
    summary,
    missing,
    media,
    updatedAt,
    template,
    current,
    accept,
    players,
  } = loaderData
  const navigation = useNavigation()
  const busy = navigation.state === 'submitting'
  const [showPaste, setShowPaste] = useState(false)
  const qs = `?edicao=${edition.edition}`

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <BackButtonPortal to="/quiz" />
      <header className="mb-6 text-center">
        <p className="text-award text-xs font-bold tracking-[0.2em] uppercase">
          ★ Só o Admin+ vê
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight uppercase sm:text-4xl">
          Enviar Quiz Night
        </h1>
      </header>

      <nav className="mb-6 flex flex-wrap justify-center gap-2">
        {editions.map((item) => (
          <Link
            key={item.edition}
            to={`/quiz/admin?edicao=${item.edition}`}
            className={
              item.edition === edition.edition
                ? UI_BUTTON_PRIMARY
                : UI_BUTTON_GHOST
            }
          >
            {item.title}
          </Link>
        ))}
      </nav>

      {actionData?.message && (
        <p className="mb-4 text-center text-sm font-semibold">
          ✓ {actionData.message}
        </p>
      )}
      {actionData?.errors && (
        <div className="border-error/40 bg-error/10 mb-4 rounded-xl border p-4 text-sm">
          <p className="font-semibold">Não deu para salvar:</p>
          <ul className="mt-1 list-disc pl-5">
            {actionData.errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-6">
        <section className={`${UI_CARD} space-y-3 p-5`}>
          <p className={UI_EYEBROW}>Situação</p>
          {hasContent ? (
            <>
              <p className="text-sm">
                <strong>{summary.length}</strong> categorias,{' '}
                <strong>
                  {summary.reduce((sum, item) => sum + item.questions, 0)}
                </strong>{' '}
                perguntas.{' '}
                {edition.open
                  ? 'Já aparece para jogar em /quiz.'
                  : 'Esta edição está marcada como "Em construção" e não aparece para jogar.'}
              </p>
              {updatedAt && (
                <p className="text-foreground/60 text-xs">
                  Atualizado em{' '}
                  {new Date(updatedAt).toLocaleString('pt-BR', {
                    timeZone: 'America/Sao_Paulo',
                  })}
                </p>
              )}
              {missing.length > 0 && (
                <p className="text-warning text-sm font-semibold">
                  Arquivos citados e ainda não enviados: {missing.join(', ')}
                </p>
              )}
              <p className="text-foreground/60 text-xs">
                {players}{' '}
                {players === 1 ? 'pessoa terminou' : 'pessoas terminaram'}
              </p>
              <div className="flex flex-wrap gap-2">
                {edition.open && (
                  <Link
                    to={`/quiz/${edition.edition}`}
                    className={UI_BUTTON_GHOST}
                  >
                    Abrir o quiz
                  </Link>
                )}
                <Link
                  to={`/quiz/${edition.edition}/ranking`}
                  className={UI_BUTTON_GHOST}
                >
                  Ranking
                </Link>
                <Form method="post" action={`/quiz/admin${qs}`}>
                  <input type="hidden" name="intent" value="resetMyAttempt" />
                  <button
                    type="submit"
                    disabled={busy}
                    className={UI_BUTTON_GHOST}
                    title="Para testar de novo: apaga só a sua partida"
                  >
                    Apagar minha partida
                  </button>
                </Form>
              </div>
            </>
          ) : (
            <p className="text-sm">
              Ainda não há perguntas. Baixe o modelo, preencha e envie abaixo.
            </p>
          )}
        </section>

        <section className={`${UI_CARD} space-y-4 p-5`}>
          <div>
            <p className={UI_EYEBROW}>1. Perguntas e gabarito</p>
            <p className="text-foreground/70 mt-1 text-sm">
              Um arquivo .json com as 9 categorias (8 com 10 perguntas e a
              última com 2). Enviar de novo substitui tudo desta edição.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadJson(template, 'quiz-night-modelo.json')}
              className={UI_BUTTON_GHOST}
            >
              Baixar modelo
            </button>
            {current && (
              <button
                type="button"
                onClick={() =>
                  downloadJson(current, `quiz-night-${edition.edition}.json`)
                }
                className={UI_BUTTON_GHOST}
              >
                Baixar o conteúdo atual
              </button>
            )}
          </div>
          <Form
            method="post"
            action={`/quiz/admin${qs}`}
            encType="multipart/form-data"
            className="space-y-3"
          >
            <input type="hidden" name="intent" value="content" />
            <input
              type="file"
              name="file"
              accept="application/json,.json"
              className={UI_FILE_INPUT}
            />
            <button
              type="button"
              onClick={() => setShowPaste((value) => !value)}
              className="text-foreground/60 text-xs underline"
            >
              {showPaste ? 'Esconder' : 'Ou colar o JSON aqui'}
            </button>
            {showPaste && (
              <textarea
                name="json"
                rows={10}
                className={`${UI_INPUT} font-mono text-xs`}
                placeholder='{ "categorias": [ ... ] }'
              />
            )}
            <div>
              <button
                type="submit"
                disabled={busy}
                className={UI_BUTTON_PRIMARY}
              >
                {busy ? 'Enviando…' : 'Salvar perguntas'}
              </button>
            </div>
          </Form>
        </section>

        <section className={`${UI_CARD} space-y-4 p-5`}>
          <div>
            <p className={UI_EYEBROW}>2. Imagens, vídeos e áudios</p>
            <p className="text-foreground/70 mt-1 text-sm">
              No JSON, use o nome do arquivo (ex.: "imagem": "tubarao.jpg").
              Vídeos do YouTube podem ir direto como link. Até 60 MB por
              arquivo; enviar um arquivo com o mesmo nome substitui o antigo.
            </p>
          </div>
          <Form
            method="post"
            action={`/quiz/admin${qs}`}
            encType="multipart/form-data"
            className="space-y-3"
          >
            <input type="hidden" name="intent" value="media" />
            <input
              type="file"
              name="files"
              multiple
              accept={accept}
              className={UI_FILE_INPUT}
            />
            <button type="submit" disabled={busy} className={UI_BUTTON_PRIMARY}>
              {busy ? 'Enviando…' : 'Enviar arquivos'}
            </button>
          </Form>
          {media.length > 0 && (
            <ul className="divide-foreground/10 divide-y text-sm">
              {media.map((item) => (
                <li key={item.name} className="flex items-center gap-3 py-2">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate underline-offset-2 hover:underline"
                  >
                    {item.name}
                  </a>
                  <Form method="post" action={`/quiz/admin${qs}`}>
                    <input type="hidden" name="intent" value="removeMedia" />
                    <input type="hidden" name="name" value={item.name} />
                    <button
                      type="submit"
                      disabled={busy}
                      className="text-error text-xs font-semibold"
                    >
                      Apagar
                    </button>
                  </Form>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
