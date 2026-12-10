-- O pop-up saiu da página do B.E.P.I.S. e foi para a página inicial.
-- Guarda o id do último pop-up fechado, assim um pop-up novo volta a aparecer.
ALTER TABLE "public"."User" DROP COLUMN IF EXISTS "bepisIntroSeenAt";
ALTER TABLE "public"."User" ADD COLUMN "homePopupSeen" TEXT;
