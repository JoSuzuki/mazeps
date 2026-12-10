-- Capa do jogo vinda do IGDB
ALTER TABLE "public"."BepisPick" ADD COLUMN     "coverImageId" TEXT,
ADD COLUMN     "igdbId" INTEGER;
