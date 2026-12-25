import type { QuizContent } from './quiz-content.server'
import type { QuizResult } from './quiz-editions'
import { gradeAnswer, POINTS_CORRECT, pointsFor } from './quiz-grade.server'

/**
 * Corrige todas as respostas (answers[categoria][pergunta]) com o gabarito.
 * Respostas a mais ou faltando contam como em branco.
 */
export function gradeQuiz(content: QuizContent, answers: unknown): QuizResult {
  const given = Array.isArray(answers) ? answers : []
  let score = 0
  let maxScore = 0
  let correct = 0
  let partial = 0
  const categories = content.categories.map((category, c) => {
    const row = Array.isArray(given[c]) ? (given[c] as unknown[]) : []
    let categoryScore = 0
    const verdicts = category.questions.map((question, q) => {
      const raw = row[q]
      const verdict = gradeAnswer(
        typeof raw === 'string' ? raw.slice(0, 500) : '',
        question,
      )
      categoryScore += pointsFor(verdict)
      if (verdict === 'correct') correct++
      if (verdict === 'partial') partial++
      return verdict
    })
    const categoryMax = category.questions.length * POINTS_CORRECT
    score += categoryScore
    maxScore += categoryMax
    return {
      number: c + 1,
      name: category.name,
      score: categoryScore,
      maxScore: categoryMax,
      verdicts,
    }
  })
  return { score, maxScore, correct, partial, categories }
}
