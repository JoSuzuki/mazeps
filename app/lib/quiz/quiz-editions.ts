/** Edições do Quiz Night (fixas). O conteúdo de cada uma fica no banco. */
export type QuizEdition = {
  /** Usado no endereço: /quiz/1 */
  edition: string
  title: string
  /** Ano em que a edição aconteceu (aparece junto do nome). */
  year: number | null
  /** false = aparece como "Em construção" mesmo que haja conteúdo. */
  open: boolean
}

export const QUIZ_EDITIONS: QuizEdition[] = [
  { edition: '1', title: 'Quiz Night 1.0', year: 2024, open: true },
  { edition: '2', title: 'Quiz Night 2.0', year: null, open: false },
  { edition: '3', title: 'Quiz Night 3.0', year: null, open: false },
]

/**
 * Formato fixo: 9 categorias. As 8 primeiras têm 10 perguntas; a nona, 2.
 */
export const QUIZ_LAYOUT = [10, 10, 10, 10, 10, 10, 10, 10, 2]

export const QUIZ_MAX_SCORE = QUIZ_LAYOUT.reduce((sum, n) => sum + n * 2, 0)

export function findQuizEdition(edition: string | undefined) {
  return QUIZ_EDITIONS.find((item) => item.edition === edition) ?? null
}

/** Mídia de uma pergunta ou categoria, já pronta para mostrar. */
export type QuizMedia =
  | { kind: 'image'; url: string; alt: string }
  | { kind: 'video'; url: string }
  | { kind: 'youtube'; url: string }
  | { kind: 'audio'; url: string }

export type PublicQuizQuestion = {
  number: number
  text: string | null
  media: QuizMedia[]
  /** Várias respostas (ex.: país e década); null = uma resposta só. */
  fields: Array<{ label: string; options: string[] | null }> | null
}

/** Resposta de uma pergunta: texto, ou um texto por campo. */
export type QuizAnswer = string | string[]

export type PublicQuizCategory = {
  number: number
  name: string
  description: string | null
  media: QuizMedia[]
  questions: PublicQuizQuestion[]
}

export type QuizVerdict = 'correct' | 'partial' | 'wrong' | 'blank'

export type QuizResult = {
  score: number
  maxScore: number
  correct: number
  partial: number
  categories: Array<{
    number: number
    name: string
    score: number
    maxScore: number
    verdicts: QuizVerdict[]
  }>
}

/** Chave das respostas guardadas no navegador durante o quiz. */
export function quizStorageKey(edition: string) {
  return `mazeps-quiz-${edition}`
}
