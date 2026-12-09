ALTER TABLE "entitlements" ADD COLUMN "source" text DEFAULT 'purchase' NOT NULL;--> statement-breakpoint
-- Les droits sans commande ont été ouverts à la main par l'admin.
UPDATE "entitlements" SET "source" = 'admin' WHERE "order_id" IS NULL;
