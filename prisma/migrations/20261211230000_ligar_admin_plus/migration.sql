-- A primeira tentativa exigia o apelido exatamente "pietro" e não encontrou a
-- conta. O e-mail é único no site, então basta ele (sem diferenciar maiúsculas
-- e ignorando espaços).
UPDATE "public"."User"
SET "isOwner" = true, "role" = 'ADMIN'
WHERE lower(trim("email")) = 'pietruco@gmail.com';
