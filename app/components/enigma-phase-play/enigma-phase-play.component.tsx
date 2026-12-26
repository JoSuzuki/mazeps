import { useEffect, useRef } from 'react'
import { Link, useFetcher } from 'react-router'
import EnigmaJourneyInterlude from '~/components/enigma-journey-interlude/enigma-journey-interlude.component'
import ParabensCelebration from '~/components/parabens-celebration/parabens-celebration.component'
import type { ExtraMediaBlock } from '~/lib/enigma-phase-extras'
import {
  findSourceCommentNode,
  sourceCommentData,
} from '~/lib/enigma-source-comment'
import { MediaType } from '~/generated/prisma/enums'

export type EnigmaPhasePlayLoaderData = {
  enigma: {
    name: string
    parabensScreenBody: string | null
    interludeScreenBody: string | null
  }
  phase: {
    id: number
    title: string
    phrase: string
    hiddenHint: string | null
    sourceComment?: string | null
    mediaType: MediaType
    mediaUrl: string | null
    imageAlt: string | null
    tipPhrase: string | null
    extraMediaBlocks: ExtraMediaBlock[]
    extraPhrases: string[]
    extraTipPhrases: string[]
    extraHiddenHints: string[]
  } | null
  isFinished: boolean
  /** `interlude`: concluiu a última fase jogável mas o enigma tem fases ainda bloqueadas ao visitante. */
  celebrationKind?: 'full' | 'interlude'
  isAdmin: boolean
}

type EnigmaPhasePlayActionResult =
  | { wrong?: true }
  | { tooManyAttempts?: true }
  | { whiteScreen?: true; message?: string }

function renderMediaBlock(
  key: string,
  mediaType: MediaType,
  mediaUrl: string | null,
  imageAlt: string | null,
  title: string,
) {
  const slotClass =
    'flex w-full shrink-0 flex-col items-center justify-center gap-2'

  if (mediaType === MediaType.IMAGE && mediaUrl) {
    return (
      <div key={key} className={slotClass}>
        <img
          src={mediaUrl}
          alt={imageAlt ?? ''}
          className="max-h-[min(50dvh,420px)] w-auto max-w-full rounded-md object-contain"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
            const msg = e.currentTarget.nextElementSibling
            if (msg instanceof HTMLElement) {
              msg.classList.remove('hidden')
            }
          }}
        />
        <p className="text-foreground/50 hidden text-center text-sm">
          Não foi possível carregar a imagem. Se o ficheiro foi removido do
          servidor, edite a fase e envie de novo ou use uma URL externa.
        </p>
      </div>
    )
  }
  if (mediaType === MediaType.VIDEO && mediaUrl) {
    return (
      <div key={key} className={slotClass}>
        <div className="aspect-video w-full max-w-2xl">
          <iframe
            src={mediaUrl}
            className="h-full w-full rounded-md"
            title={title}
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </div>
    )
  }
  if (mediaType === MediaType.AUDIO && mediaUrl) {
    return (
      <div key={key} className={slotClass}>
        <audio controls src={mediaUrl} className="w-full max-w-xl shrink-0" />
      </div>
    )
  }
  return null
}

export default function EnigmaPhasePlay({
  loaderData,
  slug,
}: {
  loaderData: EnigmaPhasePlayLoaderData
  slug: string
}) {
  const fetcher = useFetcher<EnigmaPhasePlayActionResult>()
  const answerRef = useRef<HTMLInputElement>(null)
  /** Última resposta enviada nesta fase (para o Ctrl+Z trazer de volta). */
  const lastAnswerRef = useRef('')
  const whiteScreenDialogRef = useRef<HTMLDialogElement>(null)
  const sourceComment = loaderData.phase?.sourceComment ?? null

  // A dica no código-fonte vem do servidor no topo do HTML. Ao trocar de fase
  // sem recarregar, mantém o comentário do topo igual ao da fase atual (F12).
  useEffect(() => {
    if (!sourceComment) {
      findSourceCommentNode(document)?.remove()
      return
    }
    const data = sourceCommentData(sourceComment)
    const node = findSourceCommentNode(document)
    if (node) {
      if (node.data !== data) node.data = data
    } else {
      document.insertBefore(
        document.createComment(data),
        document.doctype ?? document.documentElement,
      )
    }
    return () => {
      findSourceCommentNode(document)?.remove()
    }
  }, [sourceComment])

  useEffect(() => {
    const d = fetcher.data
    if (!d) return
    if ('whiteScreen' in d && d.whiteScreen && typeof d.message === 'string') {
      queueMicrotask(() => whiteScreenDialogRef.current?.showModal())
    }
  }, [fetcher.data])

  useEffect(() => {
    const d = fetcher.data
    if (!d || fetcher.state !== 'idle') return
    if ('wrong' in d && d.wrong && answerRef.current) {
      answerRef.current.value = ''
      answerRef.current.focus()
    }
  }, [fetcher.data, fetcher.state])

  useEffect(() => {
    if (answerRef.current) {
      answerRef.current.value = ''
    }
    lastAnswerRef.current = ''
  }, [loaderData.phase?.id])

  // Ctrl+Z (ou Cmd+Z) com a caixa vazia: devolve a última resposta enviada,
  // sem enviar de novo. Com texto na caixa, o desfazer normal continua.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isUndo =
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'z'
      if (!isUndo) return
      const input = answerRef.current
      const last = lastAnswerRef.current
      if (!input || input.disabled || !last || input.value !== '') return
      const active = document.activeElement
      const typingElsewhere =
        active !== input &&
        active instanceof HTMLElement &&
        (active.isContentEditable ||
          active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA')
      if (typingElsewhere) return
      event.preventDefault()
      input.value = last
      input.focus()
      input.setSelectionRange(last.length, last.length)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  if (loaderData.isFinished) {
    if (loaderData.celebrationKind === 'interlude') {
      return (
        <EnigmaJourneyInterlude
          enigmaName={loaderData.enigma.name}
          customBody={loaderData.enigma.interludeScreenBody}
        />
      )
    }
    return (
      <ParabensCelebration
        enigmaName={loaderData.enigma.name}
        customBody={loaderData.enigma.parabensScreenBody}
      />
    )
  }

  const { phase } = loaderData
  const extras = phase!.extraMediaBlocks ?? []
  const extraPhrases = phase!.extraPhrases ?? []
  const extraTips = phase!.extraTipPhrases ?? []
  const extraHidden = phase!.extraHiddenHints ?? []

  const whiteScreenMessage =
    fetcher.data && 'whiteScreen' in fetcher.data && fetcher.data.whiteScreen
      ? fetcher.data.message
      : undefined

  const submitBusy = fetcher.state !== 'idle'
  const answerError =
    fetcher.state === 'idle' && fetcher.data
      ? 'tooManyAttempts' in fetcher.data && fetcher.data.tooManyAttempts
        ? 'Muitas tentativas. Aguarda cerca de um minuto e tenta de novo.'
        : 'wrong' in fetcher.data && fetcher.data.wrong
          ? 'Resposta incorreta.'
          : null
      : null

  return (
    <div className="flex w-full flex-col items-center gap-4 px-6 py-2 pb-8">
      <dialog
        ref={whiteScreenDialogRef}
        className="border-primary/35 bg-background text-primary backdrop:bg-background/80 fixed top-1/2 left-1/2 z-50 w-[min(100%-2rem,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 p-6 shadow-2xl"
        onClose={() => answerRef.current?.focus()}
      >
        <p className="text-primary mb-6 max-h-[min(60dvh,20rem)] overflow-y-auto text-center text-base leading-relaxed font-medium whitespace-pre-wrap">
          {whiteScreenMessage ?? ''}
        </p>
        <div className="flex justify-center">
          <button
            type="button"
            className="bg-primary text-on-primary rounded-lg px-8 py-2.5 font-medium hover:opacity-90"
            onClick={() => whiteScreenDialogRef.current?.close()}
          >
            OK
          </button>
        </div>
      </dialog>
      <div className="flex w-full shrink-0 items-center justify-between gap-2">
        <span className="w-16 shrink-0" aria-hidden />
        <h1 className="min-w-0 flex-1 text-center text-xl leading-snug font-bold text-balance break-words whitespace-normal sm:leading-normal">
          {phase!.title}
        </h1>
        {loaderData.isAdmin ? (
          <Link
            to={`/enigmas/${slug}/edit/phases/${phase!.id}`}
            reloadDocument
            className="active:pressed relative z-10 w-16 shrink-0 text-right text-sm hover:underline"
          >
            Editar
          </Link>
        ) : (
          <span className="w-16 shrink-0" aria-hidden />
        )}
      </div>

      {(() => {
        const primaryShown =
          phase!.mediaType !== MediaType.NONE && Boolean(phase!.mediaUrl)
        const extraShown = extras.some(
          (b) => b.mediaType !== MediaType.NONE && Boolean(b.mediaUrl),
        )
        const hasMedia = primaryShown || extraShown

        const phraseEl = (
          <p
            className={`w-full shrink-0 text-center whitespace-pre-line leading-relaxed${hasMedia ? 'mt-2' : ''}`}
          >
            {phase!.phrase}
          </p>
        )

        if (!hasMedia) {
          return phraseEl
        }

        return (
          <div className="flex w-full flex-col items-center">
            <div className="flex w-full flex-col items-center gap-4">
              {primaryShown
                ? renderMediaBlock(
                    'primary-media',
                    phase!.mediaType,
                    phase!.mediaUrl,
                    phase!.imageAlt,
                    phase!.title,
                  )
                : null}
              {extras.map((b, i) =>
                b.mediaType !== MediaType.NONE && b.mediaUrl
                  ? renderMediaBlock(
                      `extra-media-${i}`,
                      b.mediaType,
                      b.mediaUrl,
                      b.imageAlt,
                      phase!.title,
                    )
                  : null,
              )}
            </div>
            {phraseEl}
          </div>
        )
      })()}
      {extraPhrases.map((p, i) => (
        <p
          key={`xp-${i}`}
          className="shrink-0 text-center leading-relaxed whitespace-pre-line"
        >
          {p}
        </p>
      ))}

      {phase!.hiddenHint ? (
        <p
          className="max-w-full shrink-0 text-center text-sm whitespace-pre-wrap select-text"
          style={{ color: 'var(--color-background)' }}
        >
          {phase!.hiddenHint}
        </p>
      ) : null}
      {extraHidden.map((h, i) => (
        <p
          key={`xh-${i}`}
          className="max-w-full shrink-0 text-center text-sm whitespace-pre-wrap select-text"
          style={{ color: 'var(--color-background)' }}
        >
          {h}
        </p>
      ))}

      <fetcher.Form
        method="post"
        onSubmit={() => {
          lastAnswerRef.current = answerRef.current?.value ?? ''
        }}
        className="flex shrink-0 flex-col items-center gap-2"
      >
        <label htmlFor="answer" className="block font-medium">
          Resposta
        </label>
        <input
          ref={answerRef}
          id="answer"
          name="answer"
          type="text"
          required
          autoComplete="off"
          disabled={submitBusy}
          className="w-48 rounded-md border-1 p-1 text-center disabled:opacity-60"
        />
        {answerError ? (
          <p className="text-error text-center text-sm" role="alert">
            {answerError}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={submitBusy}
          className="active:pressed bg-primary text-on-primary cursor-pointer rounded-md px-6 py-2 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Enviar
        </button>
      </fetcher.Form>

      {phase!.tipPhrase && (
        <p className="shrink-0 pb-1 text-center text-sm italic opacity-60">
          {phase!.tipPhrase}
        </p>
      )}
      {extraTips.map((t, i) => (
        <p
          key={`xt-${i}`}
          className="shrink-0 pb-2 text-center text-sm italic opacity-60"
        >
          {t}
        </p>
      ))}
    </div>
  )
}
