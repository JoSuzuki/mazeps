-- Admin+ (dono do site): só uma conta, ligada direto no banco.
ALTER TABLE "public"."User" ADD COLUMN "isOwner" BOOLEAN NOT NULL DEFAULT false;

-- Liga o Admin+ só na conta do Pietro (apelido e e-mail precisam bater).
UPDATE "public"."User"
SET "isOwner" = true, "role" = 'ADMIN'
WHERE "nickname" = 'pietro' AND lower("email") = 'pietruco@gmail.com';
