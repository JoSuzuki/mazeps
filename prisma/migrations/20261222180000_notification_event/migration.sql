-- Avisos passam a ficar ligados ao evento que mandou (apagar o evento apaga os avisos).
ALTER TABLE "Notification" ADD COLUMN "eventId" INTEGER;

-- Avisos antigos: descobre o evento pelo link "/events/<id>".
UPDATE "Notification" n
SET "eventId" = e."id"
FROM "Event" e
WHERE n."link" ~ '^/events/[0-9]+$'
  AND e."id" = substring(n."link" from '^/events/([0-9]+)$')::int;

-- Avisos de eventos que já foram apagados.
DELETE FROM "Notification"
WHERE "eventId" IS NULL AND "link" ~ '^/events/[0-9]+$';

CREATE INDEX "Notification_eventId_idx" ON "Notification"("eventId");

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
