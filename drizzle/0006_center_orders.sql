CREATE TABLE "center_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"public_id" text NOT NULL,
	"center_id" integer NOT NULL,
	"tier" text NOT NULL,
	"pack_size" integer NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"amount_cents" integer,
	"currency" text,
	"stripe_session_id" text,
	"stripe_payment_intent_id" text,
	"stripe_invoice_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"paid_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"units_used" integer DEFAULT 0 NOT NULL,
	"units_refunding" integer DEFAULT 0 NOT NULL,
	"units_refunded" integer DEFAULT 0 NOT NULL,
	"amount_refunded_cents" integer DEFAULT 0 NOT NULL,
	"expiry_alert_sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "center_orders_public_id_unique" UNIQUE("public_id"),
	CONSTRAINT "center_orders_stripe_session_id_unique" UNIQUE("stripe_session_id"),
	CONSTRAINT "center_orders_units_check" CHECK ("center_orders"."units_used" >= 0 and "center_orders"."units_refunding" >= 0 and "center_orders"."units_refunded" >= 0 and "center_orders"."units_used" + "center_orders"."units_refunding" + "center_orders"."units_refunded" <= "center_orders"."pack_size")
);
--> statement-breakpoint
CREATE TABLE "center_unit_movements" (
	"id" serial PRIMARY KEY NOT NULL,
	"center_id" integer NOT NULL,
	"order_id" integer,
	"kind" text NOT NULL,
	"quantity" integer NOT NULL,
	"user_id" integer,
	"actor_user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "center_orders" ADD CONSTRAINT "center_orders_center_id_dive_centers_id_fk" FOREIGN KEY ("center_id") REFERENCES "public"."dive_centers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_unit_movements" ADD CONSTRAINT "center_unit_movements_center_id_dive_centers_id_fk" FOREIGN KEY ("center_id") REFERENCES "public"."dive_centers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_unit_movements" ADD CONSTRAINT "center_unit_movements_order_id_center_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."center_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_unit_movements" ADD CONSTRAINT "center_unit_movements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "center_unit_movements" ADD CONSTRAINT "center_unit_movements_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "center_orders_center_idx" ON "center_orders" USING btree ("center_id");--> statement-breakpoint
CREATE INDEX "center_unit_movements_center_idx" ON "center_unit_movements" USING btree ("center_id");