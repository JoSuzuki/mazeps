-- Sugestões da votação da comunidade editadas pelo Admin+ (por ano).
CREATE TABLE "public"."BepisVoteSuggestion" (
    "id" SERIAL NOT NULL,
    "year" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "gameName" TEXT NOT NULL,
    "igdbId" INTEGER,
    "coverImageId" TEXT,

    CONSTRAINT "BepisVoteSuggestion_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BepisVoteSuggestion_year_idx" ON "public"."BepisVoteSuggestion"("year");
CREATE UNIQUE INDEX "BepisVoteSuggestion_year_position_key" ON "public"."BepisVoteSuggestion"("year", "position");
