/*
 * Partidas do Quiz Night: uma por perfil e por edição. As respostas de cada
 * categoria confirmada ficam no banco; ao finalizar, a nota fica guardada
 * e entra no ranking.
 */
import type {QuizAnswer, QuizResult} from './quiz-editions';
import type {PrismaClient} from '~/generated/prisma/client';

export type QuizAttempt = {
  answers: QuizAnswer[][]
  done: number
  startedAt: Date
  finishedAt: Date | null
  score: number | null
  maxScore: number | null
  correct: number | null
  partial: number | null
  categoryScores: QuizResult['categories'] | null
  durationMs: number | null
}

type Row = Omit<QuizAttempt, 'answers' | 'categoryScores'> & {
  answers: unknown
  categoryScores: unknown
}

export async function loadAttempt(
  prisma: PrismaClient,
  edition: string,
  userId: number,
): Promise<QuizAttempt | null> {
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT "answers", "done", "startedAt", "finishedAt", "score", "maxScore",
           "correct", "partial", "categoryScores", "durationMs"
    FROM "QuizAttempt" WHERE "edition" = ${edition} AND "userId" = ${userId}
    LIMIT 1`
  const row = rows[0]
  if (!row) return null
  return {
    ...row,
    answers: Array.isArray(row.answers) ? (row.answers as QuizAnswer[][]) : [],
    categoryScores: Array.isArray(row.categoryScores)
      ? (row.categoryScores as QuizResult['categories'])
      : null,
  }
}

/** Começa a partida (não faz nada se ela já existe). */
export async function startAttempt(
  prisma: PrismaClient,
  edition: string,
  userId: number,
) {
  await prisma.$executeRaw`
    INSERT INTO "QuizAttempt" ("edition", "userId")
    VALUES (${edition}, ${userId})
    ON CONFLICT ("edition", "userId") DO NOTHING`
}

/**
 * Guarda as respostas da categoria `index` (0 = primeira). Só aceita a
 * categoria da vez: não dá para pular nem refazer as já confirmadas.
 */
export async function saveCategoryAnswers(
  prisma: PrismaClient,
  edition: string,
  userId: number,
  index: number,
  answers: QuizAnswer[],
) {
  const attempt = await loadAttempt(prisma, edition, userId)
  if (!attempt || attempt.finishedAt || attempt.done !== index) return null
  const all = [...attempt.answers]
  all[index] = answers
  const json = JSON.stringify(all)
  const updated = await prisma.$executeRaw`
    UPDATE "QuizAttempt"
    SET "answers" = ${json}::jsonb, "done" = ${index + 1}
    WHERE "edition" = ${edition} AND "userId" = ${userId}
      AND "done" = ${index} AND "finishedAt" IS NULL`
  return updated === 1 ? { ...attempt, answers: all, done: index + 1 } : null
}

export async function finishAttempt(
  prisma: PrismaClient,
  edition: string,
  userId: number,
  result: QuizResult,
  startedAt: Date,
) {
  const durationMs = Math.max(0, Date.now() - startedAt.getTime())
  const categories = JSON.stringify(
    result.categories.map(({ verdicts: _verdicts, ...rest }) => ({
      ...rest,
      verdicts: [],
    })),
  )
  await prisma.$executeRaw`
    UPDATE "QuizAttempt"
    SET "finishedAt" = NOW(), "score" = ${result.score},
        "maxScore" = ${result.maxScore}, "correct" = ${result.correct},
        "partial" = ${result.partial}, "categoryScores" = ${categories}::jsonb,
        "durationMs" = ${durationMs}
    WHERE "edition" = ${edition} AND "userId" = ${userId}
      AND "finishedAt" IS NULL`
}

/** Só para o Admin+ testar de novo. */
export async function deleteAttempt(
  prisma: PrismaClient,
  edition: string,
  userId: number,
) {
  await prisma.$executeRaw`
    DELETE FROM "QuizAttempt"
    WHERE "edition" = ${edition} AND "userId" = ${userId}`
}

export type RankingRow = {
  userId: number
  nickname: string
  isSupporter: boolean
  score: number
  maxScore: number
  durationMs: number
  finishedAt: Date
}

/** Maior pontuação primeiro; no empate, quem terminou mais rápido. */
export async function loadRanking(
  prisma: PrismaClient,
  edition: string,
): Promise<RankingRow[]> {
  return prisma.$queryRaw<RankingRow[]>`
    SELECT a."userId", u."nickname", u."isSupporter", a."score",
           a."maxScore", a."durationMs", a."finishedAt"
    FROM "QuizAttempt" a
    JOIN "User" u ON u."id" = a."userId"
    WHERE a."edition" = ${edition} AND a."finishedAt" IS NOT NULL
    ORDER BY a."score" DESC, a."durationMs" ASC, a."finishedAt" ASC
    LIMIT 500`
}

/** Quantas pessoas já terminaram (para a página do Admin+). */
export async function countFinished(prisma: PrismaClient, edition: string) {
  const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count FROM "QuizAttempt"
    WHERE "edition" = ${edition} AND "finishedAt" IS NOT NULL`
  return Number(rows[0]?.count ?? 0)
}

/** "12min 34s" */
export function formatDuration(ms: number) {
  const totalSeconds = Math.round(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}min`
  return `${minutes}min ${String(seconds).padStart(2, '0')}s`
}
