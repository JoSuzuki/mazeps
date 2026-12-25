import type { QuizContent, QuizField } from './quiz-content.server'
import type { QuizResult } from './quiz-editions'
import {
  gradeAnswer,
  normalizeAnswer,
  POINTS_CORRECT,
  pointsFor,
} from './quiz-grade.server'
import type { Verdict } from './quiz-grade.server'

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
    const exact = Boolean(category.exactSpelling)
    const verdicts = category.questions.map((question, q) => {
      const raw = row[q]
      const verdict = question.fields?.length
        ? gradeFields(question.fields, raw, exact)
        : gradeAnswer(
            typeof raw === 'string' ? raw.slice(0, 500) : '',
            question,
            { exact },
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

/**
 * Pergunta com vários campos: todos certos = certa (2 pontos); pelo menos um
 * certo ou incompleto = incompleta (1 ponto).
 */
function gradeFields(
  fields: QuizField[],
  raw: unknown,
  exact: boolean,
): Verdict {
  const given = Array.isArray(raw) ? raw : []
  const verdicts = fields.map((field, f) => {
    const value = typeof given[f] === 'string' ? given[f].slice(0, 300) : ''
    if (field.options) {
      if (!value.trim()) return 'blank'
      const chosen = normalizeAnswer(value)
      return field.answers.some((answer) => normalizeAnswer(answer) === chosen)
        ? 'correct'
        : 'wrong'
    }
    return gradeAnswer(value, field, { exact })
  })
  if (verdicts.every((verdict) => verdict === 'correct')) return 'correct'
  if (verdicts.every((verdict) => verdict === 'blank')) return 'blank'
  if (
    verdicts.some((verdict) => verdict === 'correct' || verdict === 'partial')
  ) {
    return 'partial'
  }
  return 'wrong'
}
