/*
 * Progresso do quiz guardado no navegador (sessionStorage): as respostas de
 * cada categoria e quantas categorias já foram confirmadas. Some ao fechar a
 * aba. O gabarito nunca vem para o navegador; a correção é no servidor.
 */
import { quizStorageKey } from './quiz-editions'
import type { QuizAnswer } from './quiz-editions'

export type QuizProgress = {
  /** answers[categoria][pergunta] */
  answers: QuizAnswer[][]
  /** Quantas categorias já foram confirmadas (não dá para voltar nelas). */
  done: number
}

const EMPTY: QuizProgress = { answers: [], done: 0 }

export function readQuizProgress(edition: string): QuizProgress {
  try {
    const raw = window.sessionStorage.getItem(quizStorageKey(edition))
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as Partial<QuizProgress>
    return {
      answers: Array.isArray(parsed.answers) ? parsed.answers : [],
      done: typeof parsed.done === 'number' ? parsed.done : 0,
    }
  } catch {
    return EMPTY
  }
}

export function writeQuizProgress(edition: string, progress: QuizProgress) {
  try {
    window.sessionStorage.setItem(
      quizStorageKey(edition),
      JSON.stringify(progress),
    )
  } catch {
    // Sem armazenamento (aba anônima restrita): segue só na memória.
  }
}

export function clearQuizProgress(edition: string) {
  try {
    window.sessionStorage.removeItem(quizStorageKey(edition))
  } catch {
    // ignora
  }
}
