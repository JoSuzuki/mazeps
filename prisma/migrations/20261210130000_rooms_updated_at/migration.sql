-- Salas de jogo esperando há 20 minutos sem nenhuma mudança expiram.
ALTER TABLE "public"."SantoriniRoom" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "public"."DuoRegnaRoom" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
