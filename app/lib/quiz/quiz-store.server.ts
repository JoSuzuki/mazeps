/*
 * Leitura e gravação do conteúdo do Quiz Night no banco.
 */
import type { QuizContent, QuizMediaMap } from './quiz-content.server'
import type { PrismaClient } from '~/generated/prisma/client'

export type StoredQuiz = {
  content: QuizContent
  media: QuizMediaMap
  updatedAt: Date
}

type Row = { content: unknown; media: unknown; updatedAt: Date }

export async function loadQuiz(
  prisma: PrismaClient,
  edition: string,
): Promise<StoredQuiz | null> {
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT "content", "media", "updatedAt" FROM "QuizNight"
    WHERE "edition" = ${edition} LIMIT 1`
  const row = rows[0]
  if (!row) return null
  return {
    content: row.content as QuizContent,
    media: (row.media ?? {}) as QuizMediaMap,
    updatedAt: row.updatedAt,
  }
}

export async function saveQuizContent(
  prisma: PrismaClient,
  edition: string,
  content: QuizContent,
) {
  const json = JSON.stringify(content)
  await prisma.$executeRaw`
    INSERT INTO "QuizNight" ("edition", "content", "media", "updatedAt")
    VALUES (${edition}, ${json}::jsonb, '{}'::jsonb, NOW())
    ON CONFLICT ("edition")
    DO UPDATE SET "content" = EXCLUDED."content", "updatedAt" = NOW()`
}

export async function saveQuizMedia(
  prisma: PrismaClient,
  edition: string,
  media: QuizMediaMap,
) {
  const json = JSON.stringify(media)
  // Arquivos podem ser enviados antes do JSON: cria a linha com conteúdo vazio.
  await prisma.$executeRaw`
    INSERT INTO "QuizNight" ("edition", "content", "media", "updatedAt")
    VALUES (${edition}, '{"categories":[]}'::jsonb, ${json}::jsonb, NOW())
    ON CONFLICT ("edition")
    DO UPDATE SET "media" = EXCLUDED."media", "updatedAt" = NOW()`
}

/** Quiz pronto para jogar: tem todas as categorias. */
export function isQuizReady(quiz: StoredQuiz | null) {
  return Boolean(quiz && quiz.content.categories?.length)
}
