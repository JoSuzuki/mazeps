-- Votação da comunidade (Jogo do Ano do Prêmio B.E.P.I.S.): 1 voto por conta por ano.
CREATE TABLE "public"."BepisCommunityVote" (
    "id" SERIAL NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "year" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "gameName" TEXT NOT NULL,
    "igdbId" INTEGER,
    "coverImageId" TEXT,

    CONSTRAINT "BepisCommunityVote_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BepisCommunityVote_year_idx" ON "public"."BepisCommunityVote"("year");
CREATE UNIQUE INDEX "BepisCommunityVote_year_userId_key" ON "public"."BepisCommunityVote"("year", "userId");

ALTER TABLE "public"."BepisCommunityVote" ADD CONSTRAINT "BepisCommunityVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
