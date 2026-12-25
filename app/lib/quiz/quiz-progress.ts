/*
 * Rascunho do que a pessoa está digitando na categoria atual (guardado na
 * aba). As categorias confirmadas ficam no servidor; o gabarito nunca vem
 * para o navegador.
 */
import {  quizStorageKey } from './quiz-editions'
import type {QuizAnswer} from './quiz-editions';

function draftKey(edition: string, category: number) {
  return `${quizStorageKey(edition)}-rascunho-${category}`
}

export function readQuizDraft(edition: string, category: number) {
  try {
    const raw = window.sessionStorage.getItem(draftKey(edition, category))
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? (parsed as QuizAnswer[]) : null
  } catch {
    return null
  }
}

export function writeQuizDraft(
  edition: string,
  category: number,
  answers: QuizAnswer[],
) {
  try {
    window.sessionStorage.setItem(
      draftKey(edition, category),
      JSON.stringify(answers),
    )
  } catch {
    // Sem armazenamento: segue só na memória.
  }
}

export function clearQuizDraft(edition: string, category: number) {
  try {
    window.sessionStorage.removeItem(draftKey(edition, category))
  } catch {
    // ignora
  }
}
