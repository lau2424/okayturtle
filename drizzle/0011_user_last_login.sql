ALTER TABLE "users" ADD COLUMN "last_login_at" timestamp with time zone;--> statement-breakpoint
-- Les comptes existants partent de la date de mise en production : aucun n'est effacé avant trois ans.
UPDATE "users" SET "last_login_at" = now();
