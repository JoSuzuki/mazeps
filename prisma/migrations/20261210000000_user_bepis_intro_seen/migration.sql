-- Pop-up de boas-vindas do Prêmio B.E.P.I.S.: aparece só uma vez por perfil
ALTER TABLE "public"."User" ADD COLUMN     "bepisIntroSeenAt" TIMESTAMP(3);
