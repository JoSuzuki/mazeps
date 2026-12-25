-- Quiz Night: conteúdo (perguntas + gabarito) de cada edição.
CREATE TABLE "QuizNight" (
    "id" SERIAL NOT NULL,
    "edition" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "media" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuizNight_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "QuizNight_edition_key" ON "QuizNight"("edition");
