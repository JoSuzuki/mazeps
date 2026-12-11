-- Desfaz o Admin+: desliga a marca. A coluna fica (sem efeito), para o
-- histórico de migrations continuar batendo com o banco.
UPDATE "public"."User" SET "isOwner" = false WHERE "isOwner" = true;
