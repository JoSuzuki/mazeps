-- Quiz Night: uma partida por perfil e por edição (ranking).
CREATE TABLE "QuizAttempt" (
    "id" SERIAL NOT NULL,
    "edition" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "answers" JSONB NOT NULL DEFAULT '[]',
    "done" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "score" INTEGER,
    "maxScore" INTEGER,
    "correct" INTEGER,
    "partial" INTEGER,
    "categoryScores" JSONB,
    "durationMs" INTEGER,

    CONSTRAINT "QuizAttempt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "QuizAttempt_edition_userId_key" ON "QuizAttempt"("edition", "userId");
CREATE INDEX "QuizAttempt_edition_score_idx" ON "QuizAttempt"("edition", "score");

ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
