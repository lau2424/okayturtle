CREATE TABLE "center_invitations" (
	"id" serial PRIMARY KEY NOT NULL,
	"public_id" text NOT NULL,
	"center_id" integer NOT NULL,
	"email" text NOT NULL,
	"email_canonical" text NOT NULL,
	"tier" text NOT NULL,
	"level_id" integer,
	"locale" text NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reminder_sent_at" timestamp with time zone,
	"activated_at" timestamp with time zone,
	"user_id" integer,
	"order_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "center_invitations_public_id_unique" UNIQUE("public_id"),
	CONSTRAINT "center_invitations_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "center_students" (
	"center_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"share_consent_at" timestamp with time zone,
	"share_revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "center_students_center_id_user_id_pk" PRIMARY KEY("center_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "center_unit_movements" ADD COLUMN "invitation_id" integer;--> statement-breakpoint
ALTER TABLE "entitlements" ADD COLUMN "center_order_id" integer;--> statement-breakpoint
ALTER TABLE "entitlements" ADD COLUMN "center_invitation_id" integer;--> statement-breakpoint
ALTER TABLE "center_invitations" ADD CONSTRAINT "center_invitations_center_id_dive_centers_id_fk" FOREIGN KEY ("center_id") REFERENCES "public"."dive_centers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_invitations" ADD CONSTRAINT "center_invitations_level_id_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_invitations" ADD CONSTRAINT "center_invitations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_invitations" ADD CONSTRAINT "center_invitations_order_id_center_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."center_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_students" ADD CONSTRAINT "center_students_center_id_dive_centers_id_fk" FOREIGN KEY ("center_id") REFERENCES "public"."dive_centers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_students" ADD CONSTRAINT "center_students_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "center_invitations_center_idx" ON "center_invitations" USING btree ("center_id");--> statement-breakpoint
CREATE INDEX "center_invitations_email_idx" ON "center_invitations" USING btree ("email_canonical");--> statement-breakpoint
ALTER TABLE "center_unit_movements" ADD CONSTRAINT "center_unit_movements_invitation_id_center_invitations_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."center_invitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_center_order_id_center_orders_id_fk" FOREIGN KEY ("center_order_id") REFERENCES "public"."center_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_center_invitation_id_center_invitations_id_fk" FOREIGN KEY ("center_invitation_id") REFERENCES "public"."center_invitations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_center_invitation_id_unique" UNIQUE("center_invitation_id");