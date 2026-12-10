ALTER TABLE "entitlements" ADD COLUMN "ended_email_sent_at" timestamp with time zone;--> statement-breakpoint
-- Les accès déjà terminés au moment de la mise en production ne reçoivent pas d'e-mail de fin après coup.
UPDATE "entitlements" SET "ended_email_sent_at" = now() WHERE "ends_at" <= now();
