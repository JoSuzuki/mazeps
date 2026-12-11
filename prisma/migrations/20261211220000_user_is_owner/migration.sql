-- Admin+ (dono do site): só uma conta, ligada direto no banco.
ALTER TABLE "public"."User" ADD COLUMN "isOwner" BOOLEAN NOT NULL DEFAULT false;
