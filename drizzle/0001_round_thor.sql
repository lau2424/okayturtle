ALTER TABLE "orders" ADD COLUMN "stripe_payment_intent_id" text;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "import_key" text;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "variant_id" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_canonical" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "units_set" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_variant_id_question_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."question_variants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_import_key_unique" UNIQUE("import_key");--> statement-breakpoint
UPDATE "users" SET "email_canonical" = lower("email") WHERE "email_canonical" = '';--> statement-breakpoint
UPDATE "users" SET "verified_at" = "created_at" WHERE "verified_at" IS NULL AND "id" IN (SELECT "user_id" FROM "sessions" UNION SELECT "user_id" FROM "attempts" UNION SELECT "user_id" FROM "orders");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "orders_payment_intent_idx" ON "orders" ("stripe_payment_intent_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "users_email_canonical_idx" ON "users" ("email_canonical");