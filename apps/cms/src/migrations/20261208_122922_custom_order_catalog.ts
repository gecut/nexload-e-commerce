import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_custom_order_settings_allowed_file_extensions" AS ENUM('png', 'jpeg', 'pdf', 'ai', 'svg', 'eps');
  CREATE TABLE "hat_models_placements" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"title" varchar NOT NULL
  );
  
  CREATE TABLE "hat_models" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"description" varchar,
  	"image_id" integer NOT NULL,
  	"consumption_cm" numeric NOT NULL,
  	"labor_price" numeric NOT NULL,
  	"minimum_order_quantity" numeric NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "hat_models_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"fabrics_id" integer,
  	"hat_sizes_id" integer,
  	"decoration_methods_id" integer
  );
  
  CREATE TABLE "fabrics_colors" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"hex" varchar NOT NULL,
  	"available" boolean DEFAULT true
  );
  
  CREATE TABLE "fabrics" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"bolt_length_cm" numeric NOT NULL,
  	"bolt_price" numeric NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "hat_sizes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"sort_order" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "decoration_methods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"unit_price" numeric NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "custom_order_settings_quantity_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"minimum_quantity" numeric NOT NULL,
  	"discount_basis_points" numeric NOT NULL
  );
  
  CREATE TABLE "custom_order_settings_allowed_file_extensions" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_custom_order_settings_allowed_file_extensions",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "custom_order_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"full_bolt_discount_basis_points" numeric DEFAULT 0 NOT NULL,
  	"deposit_rate_basis_points" numeric DEFAULT 3000 NOT NULL,
  	"deposit_timeout_hours" numeric DEFAULT 24 NOT NULL,
  	"max_file_size_mb" numeric DEFAULT 20 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "hat_models_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "fabrics_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "hat_sizes_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "decoration_methods_id" integer;
  ALTER TABLE "hat_models_placements" ADD CONSTRAINT "hat_models_placements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."hat_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models" ADD CONSTRAINT "hat_models_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."hat_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_fabrics_fk" FOREIGN KEY ("fabrics_id") REFERENCES "public"."fabrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_hat_sizes_fk" FOREIGN KEY ("hat_sizes_id") REFERENCES "public"."hat_sizes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_decoration_methods_fk" FOREIGN KEY ("decoration_methods_id") REFERENCES "public"."decoration_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "fabrics_colors" ADD CONSTRAINT "fabrics_colors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."fabrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "custom_order_settings_quantity_tiers" ADD CONSTRAINT "custom_order_settings_quantity_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."custom_order_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "custom_order_settings_allowed_file_extensions" ADD CONSTRAINT "custom_order_settings_allowed_file_extensions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."custom_order_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "hat_models_placements_order_idx" ON "hat_models_placements" USING btree ("_order");
  CREATE INDEX "hat_models_placements_parent_id_idx" ON "hat_models_placements" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "hat_models_slug_idx" ON "hat_models" USING btree ("slug");
  CREATE INDEX "hat_models_image_idx" ON "hat_models" USING btree ("image_id");
  CREATE INDEX "hat_models_active_idx" ON "hat_models" USING btree ("active");
  CREATE INDEX "hat_models_sort_order_idx" ON "hat_models" USING btree ("sort_order");
  CREATE INDEX "hat_models_updated_at_idx" ON "hat_models" USING btree ("updated_at");
  CREATE INDEX "hat_models_created_at_idx" ON "hat_models" USING btree ("created_at");
  CREATE INDEX "hat_models_rels_order_idx" ON "hat_models_rels" USING btree ("order");
  CREATE INDEX "hat_models_rels_parent_idx" ON "hat_models_rels" USING btree ("parent_id");
  CREATE INDEX "hat_models_rels_path_idx" ON "hat_models_rels" USING btree ("path");
  CREATE INDEX "hat_models_rels_fabrics_id_idx" ON "hat_models_rels" USING btree ("fabrics_id");
  CREATE INDEX "hat_models_rels_hat_sizes_id_idx" ON "hat_models_rels" USING btree ("hat_sizes_id");
  CREATE INDEX "hat_models_rels_decoration_methods_id_idx" ON "hat_models_rels" USING btree ("decoration_methods_id");
  CREATE INDEX "fabrics_colors_order_idx" ON "fabrics_colors" USING btree ("_order");
  CREATE INDEX "fabrics_colors_parent_id_idx" ON "fabrics_colors" USING btree ("_parent_id");
  CREATE INDEX "fabrics_active_idx" ON "fabrics" USING btree ("active");
  CREATE INDEX "fabrics_sort_order_idx" ON "fabrics" USING btree ("sort_order");
  CREATE INDEX "fabrics_updated_at_idx" ON "fabrics" USING btree ("updated_at");
  CREATE INDEX "fabrics_created_at_idx" ON "fabrics" USING btree ("created_at");
  CREATE INDEX "hat_sizes_sort_order_idx" ON "hat_sizes" USING btree ("sort_order");
  CREATE INDEX "hat_sizes_active_idx" ON "hat_sizes" USING btree ("active");
  CREATE INDEX "hat_sizes_updated_at_idx" ON "hat_sizes" USING btree ("updated_at");
  CREATE INDEX "hat_sizes_created_at_idx" ON "hat_sizes" USING btree ("created_at");
  CREATE INDEX "decoration_methods_active_idx" ON "decoration_methods" USING btree ("active");
  CREATE INDEX "decoration_methods_sort_order_idx" ON "decoration_methods" USING btree ("sort_order");
  CREATE INDEX "decoration_methods_updated_at_idx" ON "decoration_methods" USING btree ("updated_at");
  CREATE INDEX "decoration_methods_created_at_idx" ON "decoration_methods" USING btree ("created_at");
  CREATE INDEX "custom_order_settings_quantity_tiers_order_idx" ON "custom_order_settings_quantity_tiers" USING btree ("_order");
  CREATE INDEX "custom_order_settings_quantity_tiers_parent_id_idx" ON "custom_order_settings_quantity_tiers" USING btree ("_parent_id");
  CREATE INDEX "custom_order_settings_allowed_file_extensions_order_idx" ON "custom_order_settings_allowed_file_extensions" USING btree ("order");
  CREATE INDEX "custom_order_settings_allowed_file_extensions_parent_idx" ON "custom_order_settings_allowed_file_extensions" USING btree ("parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hat_models_fk" FOREIGN KEY ("hat_models_id") REFERENCES "public"."hat_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_fabrics_fk" FOREIGN KEY ("fabrics_id") REFERENCES "public"."fabrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hat_sizes_fk" FOREIGN KEY ("hat_sizes_id") REFERENCES "public"."hat_sizes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_decoration_methods_fk" FOREIGN KEY ("decoration_methods_id") REFERENCES "public"."decoration_methods"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_hat_models_id_idx" ON "payload_locked_documents_rels" USING btree ("hat_models_id");
  CREATE INDEX "payload_locked_documents_rels_fabrics_id_idx" ON "payload_locked_documents_rels" USING btree ("fabrics_id");
  CREATE INDEX "payload_locked_documents_rels_hat_sizes_id_idx" ON "payload_locked_documents_rels" USING btree ("hat_sizes_id");
  CREATE INDEX "payload_locked_documents_rels_decoration_methods_id_idx" ON "payload_locked_documents_rels" USING btree ("decoration_methods_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "hat_models_placements" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "hat_models" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "hat_models_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "fabrics_colors" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "fabrics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "hat_sizes" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "decoration_methods" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "custom_order_settings_quantity_tiers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "custom_order_settings_allowed_file_extensions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "custom_order_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "hat_models_placements" CASCADE;
  DROP TABLE "hat_models" CASCADE;
  DROP TABLE "hat_models_rels" CASCADE;
  DROP TABLE "fabrics_colors" CASCADE;
  DROP TABLE "fabrics" CASCADE;
  DROP TABLE "hat_sizes" CASCADE;
  DROP TABLE "decoration_methods" CASCADE;
  DROP TABLE "custom_order_settings_quantity_tiers" CASCADE;
  DROP TABLE "custom_order_settings_allowed_file_extensions" CASCADE;
  DROP TABLE "custom_order_settings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_hat_models_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_fabrics_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_hat_sizes_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_decoration_methods_fk";
  
  DROP INDEX "payload_locked_documents_rels_hat_models_id_idx";
  DROP INDEX "payload_locked_documents_rels_fabrics_id_idx";
  DROP INDEX "payload_locked_documents_rels_hat_sizes_id_idx";
  DROP INDEX "payload_locked_documents_rels_decoration_methods_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "hat_models_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "fabrics_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "hat_sizes_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "decoration_methods_id";
  DROP TYPE "public"."enum_custom_order_settings_allowed_file_extensions";`)
}
