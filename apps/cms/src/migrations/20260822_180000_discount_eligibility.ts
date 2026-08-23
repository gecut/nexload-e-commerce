import { sql } from "@payloadcms/db-postgres";

import type { MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db, }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_discounts_scope" AS ENUM('all', 'products', 'categories');

    ALTER TABLE "discounts"
      ADD COLUMN "scope" "enum_discounts_scope" DEFAULT 'all' NOT NULL;
    ALTER TABLE "discounts" ALTER COLUMN "active" SET DEFAULT false;
    UPDATE discounts SET scope = 'all' WHERE scope IS NULL;
    UPDATE orders
    SET discount_snapshot = discount_snapshot
      || jsonb_build_object('scope', 'all', 'eligibleSubtotal', subtotal)
    WHERE discount_snapshot IS NOT NULL
      AND (
        NOT discount_snapshot ? 'scope'
        OR NOT discount_snapshot ? 'eligibleSubtotal'
      );

    CREATE TABLE "discount_products" (
      "id" serial PRIMARY KEY NOT NULL,
      "discount_id" integer NOT NULL,
      "product_id" integer NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    CREATE TABLE "discount_categories" (
      "id" serial PRIMARY KEY NOT NULL,
      "discount_id" integer NOT NULL,
      "category_id" integer NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "discount_products"
      ADD CONSTRAINT "discount_products_discount_id_discounts_id_fk"
        FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE restrict,
      ADD CONSTRAINT "discount_products_product_id_products_id_fk"
        FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict;
    ALTER TABLE "discount_categories"
      ADD CONSTRAINT "discount_categories_discount_id_discounts_id_fk"
        FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE restrict,
      ADD CONSTRAINT "discount_categories_category_id_categories_id_fk"
        FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict;

    CREATE INDEX "discount_products_discount_idx" ON "discount_products" ("discount_id");
    CREATE INDEX "discount_products_product_idx" ON "discount_products" ("product_id");
    CREATE INDEX "discount_products_updated_at_idx" ON "discount_products" ("updated_at");
    CREATE INDEX "discount_products_created_at_idx" ON "discount_products" ("created_at");
    CREATE UNIQUE INDEX "discount_products_discount_product_unique"
      ON "discount_products" ("discount_id", "product_id");
    CREATE INDEX "discount_categories_discount_idx" ON "discount_categories" ("discount_id");
    CREATE INDEX "discount_categories_category_idx" ON "discount_categories" ("category_id");
    CREATE INDEX "discount_categories_updated_at_idx" ON "discount_categories" ("updated_at");
    CREATE INDEX "discount_categories_created_at_idx" ON "discount_categories" ("created_at");
    CREATE UNIQUE INDEX "discount_categories_discount_category_unique"
      ON "discount_categories" ("discount_id", "category_id");

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN "discount_products_id" integer,
      ADD COLUMN "discount_categories_id" integer;
    ALTER TABLE "payload_locked_documents_rels"
      ADD CONSTRAINT "payload_locked_documents_rels_discount_products_fk"
        FOREIGN KEY ("discount_products_id") REFERENCES "public"."discount_products"("id") ON DELETE cascade,
      ADD CONSTRAINT "payload_locked_documents_rels_discount_categories_fk"
        FOREIGN KEY ("discount_categories_id") REFERENCES "public"."discount_categories"("id") ON DELETE cascade;
    CREATE INDEX "payload_locked_documents_rels_discount_products_id_idx"
      ON "payload_locked_documents_rels" ("discount_products_id");
    CREATE INDEX "payload_locked_documents_rels_discount_categories_id_idx"
      ON "payload_locked_documents_rels" ("discount_categories_id");

    CREATE FUNCTION lock_product_category_for_discount_quote()
    RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      target_product_id integer;
    BEGIN
      FOR target_product_id IN
        SELECT DISTINCT product_id
        FROM (VALUES (
          CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.product_id END
        ), (
          CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE NEW.product_id END
        )) AS products(product_id)
        WHERE product_id IS NOT NULL
        ORDER BY product_id
      LOOP
        PERFORM lock_pricing_product(target_product_id);
      END LOOP;
      RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    END;
    $$;
    CREATE TRIGGER product_categories_lock_for_discount_quote
      BEFORE INSERT OR UPDATE OR DELETE ON product_categories
      FOR EACH ROW EXECUTE FUNCTION lock_product_category_for_discount_quote();

    CREATE FUNCTION lock_discount_scope(target_discount_id integer)
    RETURNS void LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM id FROM discounts WHERE id = target_discount_id FOR UPDATE;
      PERFORM pg_advisory_xact_lock(70202, target_discount_id);
    END;
    $$;

    CREATE FUNCTION enforce_discount_scope_target()
    RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      current_scope enum_discounts_scope;
      current_active boolean;
      target_discount_id integer;
      remaining_targets integer;
    BEGIN
      target_discount_id := CASE WHEN TG_OP = 'DELETE' THEN OLD.discount_id ELSE NEW.discount_id END;
      IF TG_OP = 'UPDATE' AND NEW.discount_id <> OLD.discount_id THEN
        RAISE EXCEPTION 'discount target relationships are immutable' USING ERRCODE = '23514';
      END IF;
      PERFORM lock_discount_scope(target_discount_id);
      SELECT scope, active INTO current_scope, current_active
      FROM discounts WHERE id = target_discount_id;

      IF TG_TABLE_NAME = 'discount_products' AND current_scope <> 'products' THEN
        RAISE EXCEPTION 'discount product target requires products scope' USING ERRCODE = '23514';
      END IF;
      IF TG_TABLE_NAME = 'discount_categories' AND current_scope <> 'categories' THEN
        RAISE EXCEPTION 'discount category target requires categories scope' USING ERRCODE = '23514';
      END IF;
      IF TG_OP = 'DELETE' AND current_active THEN
        IF TG_TABLE_NAME = 'discount_products' THEN
          SELECT count(*) INTO remaining_targets FROM discount_products
          WHERE discount_id = target_discount_id AND id <> OLD.id;
        ELSE
          SELECT count(*) INTO remaining_targets FROM discount_categories
          WHERE discount_id = target_discount_id AND id <> OLD.id;
        END IF;
        IF remaining_targets = 0 THEN
          RAISE EXCEPTION 'active scoped discount requires at least one target' USING ERRCODE = '23514';
        END IF;
      END IF;
      RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    END;
    $$;
    CREATE TRIGGER discount_products_scope_target_check
      BEFORE INSERT OR UPDATE OR DELETE ON discount_products
      FOR EACH ROW EXECUTE FUNCTION enforce_discount_scope_target();
    CREATE TRIGGER discount_categories_scope_target_check
      BEFORE INSERT OR UPDATE OR DELETE ON discount_categories
      FOR EACH ROW EXECUTE FUNCTION enforce_discount_scope_target();

    CREATE FUNCTION enforce_discount_scope()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM pg_advisory_xact_lock(70202, NEW.id);
      IF NEW.scope = 'all' AND (
        EXISTS (SELECT 1 FROM discount_products WHERE discount_id = NEW.id)
        OR EXISTS (SELECT 1 FROM discount_categories WHERE discount_id = NEW.id)
      ) THEN
        RAISE EXCEPTION 'all-scope discount cannot retain scoped targets' USING ERRCODE = '23514';
      END IF;
      IF NEW.scope = 'products' AND EXISTS (
        SELECT 1 FROM discount_categories WHERE discount_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'products-scope discount cannot retain category targets' USING ERRCODE = '23514';
      END IF;
      IF NEW.scope = 'categories' AND EXISTS (
        SELECT 1 FROM discount_products WHERE discount_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'categories-scope discount cannot retain product targets' USING ERRCODE = '23514';
      END IF;
      IF NEW.active AND NEW.scope = 'products' AND NOT EXISTS (
        SELECT 1 FROM discount_products WHERE discount_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'active products discount requires a target' USING ERRCODE = '23514';
      END IF;
      IF NEW.active AND NEW.scope = 'categories' AND NOT EXISTS (
        SELECT 1 FROM discount_categories WHERE discount_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'active categories discount requires a target' USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
    CREATE CONSTRAINT TRIGGER discount_scope_target_check
      AFTER INSERT OR UPDATE OF scope, active ON discounts
      DEFERRABLE INITIALLY IMMEDIATE
      FOR EACH ROW EXECUTE FUNCTION enforce_discount_scope();
  `);
}

export async function down(): Promise<void> {
  throw new Error("No destructive down migration is provided for discount eligibility.");
}
