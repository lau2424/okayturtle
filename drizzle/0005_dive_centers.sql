CREATE TABLE "dive_centers" (
	"id" serial PRIMARY KEY NOT NULL,
	"public_id" text NOT NULL,
	"manager_user_id" integer NOT NULL,
	"name" text NOT NULL,
	"country" text NOT NULL,
	"vat_number" text,
	"website" text,
	"email_locale" text DEFAULT 'en' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dive_centers_public_id_unique" UNIQUE("public_id"),
	CONSTRAINT "dive_centers_manager_user_id_unique" UNIQUE("manager_user_id")
);
--> statement-breakpoint
ALTER TABLE "dive_centers" ADD CONSTRAINT "dive_centers_manager_user_id_users_id_fk" FOREIGN KEY ("manager_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;