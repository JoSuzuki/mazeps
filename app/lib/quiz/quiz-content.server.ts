/*
 * Conteúdo do Quiz Night (JSON enviado pelo Admin+ em /quiz/admin).
 *
 * {
 *   "categorias": [
 *     {
 *       "nome": "Cinema",
 *       "descricao": "opcional",
 *       "imagem" | "video" | "audio": "opcional (vale para a categoria toda)",
 *       "perguntas": [
 *         {
 *           "pergunta": "Quem dirigiu Tubarão?",
 *           "imagem": "tubarao.jpg",            (opcional)
 *           "video": "trecho.mp4 ou link do YouTube", (opcional)
 *           "audio": "trilha.mp3",              (opcional)
 *           "resposta": "Steven Spielberg" ou ["Spielberg", "Steven Spielberg"],
 *           "parcial": ["Spielberg"]            (opcional: vale 1 ponto; com
 *                                                a lista, só ela vale 1 ponto)
 *         }
 *       ]
 *     }
 *   ]
 * }
 *
 * "grafiaExata": true na categoria exige a grafia 100% correta (acentos
 * inclusive; só maiúsculas e pontuação no fim não contam).
 *
 * Pergunta com mais de uma resposta (ex.: país e década): em vez de
 * "resposta", use "campos". Acertar todos vale 2 pontos; só parte, 1 ponto.
 * Um campo com "opcoes" vira uma lista para escolher.
 *
 *   "campos": [
 *     { "nome": "País", "resposta": ["EUA", "Estados Unidos"] },
 *     { "nome": "Década", "opcoes": ["1950", "1960"], "resposta": "1960" }
 *   ]
 *
 * Os nomes de arquivo apontam para os arquivos enviados na mesma página.
 */
import { QUIZ_LAYOUT } from './quiz-editions'
import type { PublicQuizCategory, QuizMedia } from './quiz-editions'
import { toYouTubeEmbedUrl } from '~/lib/youtube'

export type QuizField = {
  label: string
  answers: string[]
  partials: string[]
  /** Com opções, a resposta é escolhida numa lista. */
  options: string[] | null
}

export type QuizQuestion = {
  text: string | null
  image: string | null
  video: string | null
  audio: string | null
  answers: string[]
  partials: string[]
  /** Pergunta com várias respostas (todas certas = 2 pontos). */
  fields?: QuizField[] | null
}

export type QuizCategory = {
  name: string
  description: string | null
  /** "grafiaExata": sem tolerância a erros de digitação nem acentos. */
  exactSpelling?: boolean
  image: string | null
  video: string | null
  audio: string | null
  questions: QuizQuestion[]
}

export type QuizContent = { categories: QuizCategory[] }

/** Nome original do arquivo (minúsculas) → endereço salvo em /uploads/quiz/... */
export type QuizMediaMap = Record<string, string>

/** Nomes de arquivo comparados sem diferença de maiúsculas. */
export function mediaKey(name: string) {
  return name.trim().toLowerCase()
}

const MAX_TEXT = 2000

function text(value: unknown, max = MAX_TEXT) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim().slice(0, max)
  return trimmed === '' ? null : trimmed
}

function textList(value: unknown) {
  const list = Array.isArray(value) ? value : [value]
  return list
    .map((item) => text(item, 300))
    .filter((item): item is string => item !== null)
}

/**
 * Lê e confere o JSON. Devolve o conteúdo ou a lista de problemas
 * (mensagens em português para mostrar na página do Admin+).
 */
export function parseQuizContent(
  raw: unknown,
): { ok: true; content: QuizContent } | { ok: false; errors: string[] } {
  const errors: string[] = []
  const root = raw as { categorias?: unknown } | null
  if (!root || typeof root !== 'object' || !Array.isArray(root.categorias)) {
    return { ok: false, errors: ['Falta a lista "categorias".'] }
  }
  if (root.categorias.length !== QUIZ_LAYOUT.length) {
    errors.push(
      `São ${QUIZ_LAYOUT.length} categorias; o arquivo tem ${root.categorias.length}.`,
    )
  }

  const categories: QuizCategory[] = root.categorias.map((rawCategory, c) => {
    const category = (rawCategory ?? {}) as Record<string, unknown>
    const label = `Categoria ${c + 1}`
    const name = text(category.nome, 120)
    if (!name) errors.push(`${label}: falta o "nome".`)
    const rawQuestions = Array.isArray(category.perguntas)
      ? category.perguntas
      : []
    const expected = QUIZ_LAYOUT[c]
    if (expected !== undefined && rawQuestions.length !== expected) {
      errors.push(
        `${label}: precisa de ${expected} perguntas; tem ${rawQuestions.length}.`,
      )
    }
    const questions = rawQuestions.map((rawQuestion, q) => {
      const question = (rawQuestion ?? {}) as Record<string, unknown>
      const qLabel = `${label}, pergunta ${q + 1}`
      const item: QuizQuestion = {
        text: text(question.pergunta),
        image: text(question.imagem, 500),
        video: text(question.video, 500),
        audio: text(question.audio, 500),
        answers: textList(question.resposta),
        partials: textList(question.parcial),
        fields: null,
      }
      if (Array.isArray(question.campos)) {
        if (question.campos.length < 2 || question.campos.length > 4) {
          errors.push(`${qLabel}: "campos" precisa de 2 a 4 itens.`)
        }
        item.fields = question.campos.map((rawField, f) => {
          const field = (rawField ?? {}) as Record<string, unknown>
          const options = Array.isArray(field.opcoes)
            ? textList(field.opcoes)
            : null
          const parsed: QuizField = {
            label: text(field.nome, 60) ?? `Resposta ${f + 1}`,
            answers: textList(field.resposta),
            partials: textList(field.parcial),
            options: options?.length ? options : null,
          }
          if (parsed.answers.length === 0) {
            errors.push(`${qLabel}, campo ${f + 1}: falta a "resposta".`)
          }
          if (
            parsed.options &&
            !parsed.answers.every((answer) => parsed.options!.includes(answer))
          ) {
            errors.push(
              `${qLabel}, campo ${f + 1}: a "resposta" precisa estar nas "opcoes".`,
            )
          }
          return parsed
        })
      }
      if (!item.text && !item.image && !item.video && !item.audio) {
        errors.push(
          `${qLabel}: precisa de "pergunta", "imagem", "video" ou "audio".`,
        )
      }
      if (item.answers.length === 0 && !item.fields) {
        errors.push(`${qLabel}: falta a "resposta".`)
      }
      return item
    })
    return {
      name: name ?? label,
      description: text(category.descricao),
      exactSpelling: category.grafiaExata === true,
      image: text(category.imagem, 500),
      video: text(category.video, 500),
      audio: text(category.audio, 500),
      questions,
    }
  })

  return errors.length
    ? { ok: false, errors }
    : { ok: true, content: { categories } }
}

/** Arquivos citados no conteúdo que ainda não foram enviados. */
export function missingMedia(content: QuizContent, media: QuizMediaMap) {
  const missing = new Set<string>()
  const check = (value: string | null) => {
    if (value && !isExternalUrl(value) && !media[mediaKey(value)]) {
      missing.add(value)
    }
  }
  for (const category of content.categories) {
    check(category.image)
    check(category.video)
    check(category.audio)
    for (const question of category.questions) {
      check(question.image)
      check(question.video)
      check(question.audio)
    }
  }
  return [...missing]
}

function isExternalUrl(value: string) {
  return /^https:\/\//i.test(value)
}

function isYouTube(value: string) {
  return /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(value)
}

function resolveMedia(
  item: { image: string | null; video: string | null; audio: string | null },
  media: QuizMediaMap,
  alt: string,
): QuizMedia[] {
  const out: QuizMedia[] = []
  const url = (value: string) =>
    isExternalUrl(value) ? value : (media[mediaKey(value)] ?? null)
  if (item.image) {
    const src = url(item.image)
    if (src) out.push({ kind: 'image', url: src, alt })
  }
  if (item.video) {
    if (isYouTube(item.video)) {
      out.push({ kind: 'youtube', url: toYouTubeEmbedUrl(item.video) })
    } else {
      const src = url(item.video)
      if (src) out.push({ kind: 'video', url: src })
    }
  }
  if (item.audio) {
    const src = url(item.audio)
    if (src) out.push({ kind: 'audio', url: src })
  }
  return out
}

/** Uma categoria sem o gabarito (o que vai para o navegador). */
export function publicCategory(
  content: QuizContent,
  media: QuizMediaMap,
  index: number,
): PublicQuizCategory | null {
  const category = content.categories[index]
  if (!category) return null
  return {
    number: index + 1,
    name: category.name,
    description: category.description,
    media: resolveMedia(category, media, category.name),
    questions: category.questions.map((question, q) => ({
      number: q + 1,
      text: question.text,
      media: resolveMedia(question, media, `Pergunta ${q + 1}`),
      fields: question.fields?.length
        ? question.fields.map((field) => ({
            label: field.label,
            options: field.options,
          }))
        : null,
    })),
  }
}

/** Modelo para baixar na página do Admin+ (só textos de exemplo). */
export function quizTemplate() {
  return {
    categorias: QUIZ_LAYOUT.map((count, c) => ({
      nome: `Categoria ${c + 1}`,
      descricao: c === 0 ? 'Texto opcional mostrado no topo da categoria' : '',
      perguntas: Array.from({ length: count }, (_, q) => ({
        pergunta: `Pergunta ${q + 1} da categoria ${c + 1}`,
        ...(c === 0 && q === 0 ? { imagem: 'exemplo.jpg' } : {}),
        ...(c === 0 && q === 1
          ? { video: 'https://www.youtube.com/watch?v=XXXXXXXXXXX' }
          : {}),
        resposta:
          c === 0 && q === 2 ? ['Resposta', 'Outra forma aceita'] : 'Resposta',
        ...(c === 0 && q === 3 ? { parcial: ['Parte da resposta'] } : {}),
      })),
    })),
  }
}

/** Conteúdo salvo de volta no formato do arquivo (para baixar e editar). */
export function quizToFile(content: QuizContent) {
  const media = (item: {
    image: string | null
    video: string | null
    audio: string | null
  }) => ({
    ...(item.image ? { imagem: item.image } : {}),
    ...(item.video ? { video: item.video } : {}),
    ...(item.audio ? { audio: item.audio } : {}),
  })
  return {
    categorias: content.categories.map((category) => ({
      nome: category.name,
      ...(category.description ? { descricao: category.description } : {}),
      ...(category.exactSpelling ? { grafiaExata: true } : {}),
      ...media(category),
      perguntas: category.questions.map((question) => ({
        ...(question.text ? { pergunta: question.text } : {}),
        ...media(question),
        ...(question.fields?.length
          ? {
              campos: question.fields.map((field) => ({
                nome: field.label,
                ...(field.options ? { opcoes: field.options } : {}),
                resposta:
                  field.answers.length === 1 ? field.answers[0] : field.answers,
                ...(field.partials.length ? { parcial: field.partials } : {}),
              })),
            }
          : {
              resposta:
                question.answers.length === 1
                  ? question.answers[0]
                  : question.answers,
              ...(question.partials.length
                ? { parcial: question.partials }
                : {}),
            }),
      })),
    })),
  }
}
