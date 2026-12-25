/*
 * Correção das respostas do Quiz Night.
 * - Certa (2 pontos): igual a uma resposta aceita, tolerando acentos,
 *   maiúsculas, pontuação, artigos e pequenos erros de digitação.
 * - Incompleta (1 ponto): igual a uma resposta parcial cadastrada (ex.: só o
 *   sobrenome). Se a pergunta não tem parciais cadastradas, vale parte das
 *   palavras da resposta certa, sem nada errado.
 * - Frases longas (3+ palavras): certa com 2/3 das palavras, em qualquer
 *   ordem; incompleta com pelo menos 30%.
 * - Errada ou em branco: 0.
 */

export const POINTS_CORRECT = 2
export const POINTS_PARTIAL = 1

/** Parecido o suficiente para contar como a mesma palavra/frase (0 a 1). */
const SIMILAR_ENOUGH = 0.85
const SIMILAR_WORD = 0.8

const STOP_WORDS = new Set([
  'o',
  'a',
  'os',
  'as',
  'um',
  'uma',
  'uns',
  'umas',
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'the',
  'of',
  'and',
])

export type Verdict = 'correct' | 'partial' | 'wrong' | 'blank'

export function normalizeAnswer(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' e ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function words(text: string) {
  return normalizeAnswer(text)
    .split(' ')
    .filter((word) => word && !STOP_WORDS.has(word))
}

function levenshtein(a: string, b: string) {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
    }
    previous = current
  }
  return previous[b.length]
}

/** Semelhança entre 0 e 1 (1 = igual). */
function similarity(a: string, b: string) {
  if (!a && !b) return 1
  const longest = Math.max(a.length, b.length)
  return 1 - levenshtein(a, b) / longest
}

/** Mesma resposta, sem artigos/acentos e com tolerância a erros de digitação. */
function sameAnswer(given: string, expected: string) {
  const a = words(given).join(' ')
  const b = words(expected).join(' ')
  if (!a || !b) return false
  if (a === b) return true
  // Números precisam bater exatamente (ano 1994 ≠ 1995).
  if (/\d/.test(a) || /\d/.test(b)) {
    return a.replace(/\s/g, '') === b.replace(/\s/g, '')
  }
  // Palavras curtas não têm folga para erro de digitação.
  if (b.length <= 4) return false
  return similarity(a, b) >= SIMILAR_ENOUGH
}

function wordMatches(word: string, candidates: string[]) {
  return candidates.some(
    (candidate) =>
      candidate === word ||
      (candidate.length > 4 && similarity(word, candidate) >= SIMILAR_WORD),
  )
}

/**
 * Frases (3+ palavras diferentes): quanto da resposta certa apareceu, sem
 * contar repetições nem a ordem. `precision` evita encher de palavras soltas.
 */
function phraseMatch(given: string, expected: string) {
  const expectedWords = [...new Set(words(expected))]
  if (expectedWords.length < 3) return null
  const givenWords = [...new Set(words(given))]
  if (givenWords.length === 0) return null
  const covered = expectedWords.filter((word) =>
    wordMatches(word, givenWords),
  ).length
  const useful = givenWords.filter((word) =>
    wordMatches(word, expectedWords),
  ).length
  // Números da resposta (ex.: "Senhor dos Anéis 3") não podem faltar.
  const numbersOk = expectedWords
    .filter((word) => /\d/.test(word))
    .every((word) => givenWords.includes(word))
  return {
    coverage: covered / expectedWords.length,
    precision: useful / givenWords.length,
    numbersOk,
  }
}

/** Frase certa: 2/3 das palavras da resposta, sem muita coisa a mais. */
const PHRASE_CORRECT = 0.66
/** Frase incompleta: pelo menos 30% das palavras da resposta. */
const PHRASE_PARTIAL = 0.3
const PHRASE_PRECISION = 0.5

/**
 * Parte da resposta: todas as palavras escritas estão na resposta certa e
 * cobrem pelo menos uma palavra dela, mas não todas.
 */
function isPartOf(given: string, expected: string) {
  const givenWords = words(given)
  const expectedWords = words(expected)
  if (givenWords.length === 0 || expectedWords.length < 2) return false
  if (givenWords.length >= expectedWords.length) return false
  return givenWords.every((word) => wordMatches(word, expectedWords))
}

export type GradableQuestion = {
  answers: string[]
  partials?: string[]
}

/**
 * Grafia exata: só ignora maiúsculas, espaços a mais e pontuação no fim.
 * Acentos e letras precisam estar iguais.
 */
function exactText(text: string) {
  return text
    .normalize('NFC')
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’.!?;:,]+$/g, '')
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('pt-BR')
}

export function gradeAnswer(
  given: string | null | undefined,
  question: GradableQuestion,
  options: { exact?: boolean } = {},
): Verdict {
  const text = (given ?? '').trim()
  if (!normalizeAnswer(text)) return 'blank'
  if (options.exact) {
    const typed = exactText(text)
    if (question.answers.some((answer) => exactText(answer) === typed)) {
      return 'correct'
    }
    return (question.partials ?? []).some(
      (answer) => exactText(answer) === typed,
    )
      ? 'partial'
      : 'wrong'
  }
  if (question.answers.some((answer) => sameAnswer(text, answer))) {
    return 'correct'
  }
  const phrases = question.answers
    .map((answer) => phraseMatch(text, answer))
    .filter((match) => match !== null && match.precision >= PHRASE_PRECISION)
  if (
    phrases.some(
      (match) => match!.coverage >= PHRASE_CORRECT && match!.numbersOk,
    )
  ) {
    return 'correct'
  }
  const partials = question.partials ?? []
  if (partials.length > 0) {
    // Com respostas parciais cadastradas, só elas valem 1 ponto.
    return partials.some((answer) => sameAnswer(text, answer))
      ? 'partial'
      : 'wrong'
  }
  // Sem lista: parte das palavras da resposta certa vale 1 ponto.
  if (phrases.some((match) => match!.coverage >= PHRASE_PARTIAL)) {
    return 'partial'
  }
  if (
    question.answers.some(
      (answer) => new Set(words(answer)).size < 3 && isPartOf(text, answer),
    )
  ) {
    return 'partial'
  }
  return 'wrong'
}

export function pointsFor(verdict: Verdict) {
  if (verdict === 'correct') return POINTS_CORRECT
  if (verdict === 'partial') return POINTS_PARTIAL
  return 0
}
