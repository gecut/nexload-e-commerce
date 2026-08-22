import { sql } from '@payloadcms/db-postgres'

import type { MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_order_items_pricing_snapshot_source" AS ENUM('base', 'tier');
  CREATE TABLE "pricing_tiers" (
    "id" serial PRIMARY KEY NOT NULL,
    "product_id" integer NOT NULL,
    "minimum_quantity" numeric NOT NULL,
    "maximum_quantity" numeric,
    "active" boolean DEFAULT false,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "pricing_tier_prices" (
    "id" serial PRIMARY KEY NOT NULL,
    "pricing_tier_id" integer NOT NULL,
    "variant_id" integer NOT NULL,
    "unit_price" numeric NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "order_items" ADD COLUMN "pricing_tier_id" integer;
  ALTER TABLE "order_items" ADD COLUMN "pricing_snapshot_source" "enum_order_items_pricing_snapshot_source";
  ALTER TABLE "order_items" ADD COLUMN "pricing_snapshot_base_unit_price" numeric;
  ALTER TABLE "order_items" ADD COLUMN "pricing_snapshot_effective_unit_price" numeric;
  ALTER TABLE "order_items" ADD COLUMN "pricing_snapshot_tier_id" numeric;
  ALTER TABLE "order_items" ADD COLUMN "pricing_snapshot_minimum_quantity" numeric;
  ALTER TABLE "order_items" ADD COLUMN "pricing_snapshot_maximum_quantity" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pricing_tiers_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pricing_tier_prices_id" integer;
  ALTER TABLE "pricing_tiers" ADD CONSTRAINT "pricing_tiers_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "pricing_tier_prices" ADD CONSTRAINT "pricing_tier_prices_pricing_tier_id_pricing_tiers_id_fk" FOREIGN KEY ("pricing_tier_id") REFERENCES "public"."pricing_tiers"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "pricing_tier_prices" ADD CONSTRAINT "pricing_tier_prices_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;
  CREATE INDEX "pricing_tiers_product_idx" ON "pricing_tiers" USING btree ("product_id");
  CREATE INDEX "pricing_tiers_minimum_quantity_idx" ON "pricing_tiers" USING btree ("minimum_quantity");
  CREATE INDEX "pricing_tiers_active_idx" ON "pricing_tiers" USING btree ("active");
  CREATE INDEX "pricing_tiers_updated_at_idx" ON "pricing_tiers" USING btree ("updated_at");
  CREATE INDEX "pricing_tiers_created_at_idx" ON "pricing_tiers" USING btree ("created_at");
  CREATE UNIQUE INDEX "pricing_tiers_product_minimum_unique" ON "pricing_tiers" USING btree ("product_id","minimum_quantity");
  CREATE INDEX "pricing_tier_prices_pricing_tier_idx" ON "pricing_tier_prices" USING btree ("pricing_tier_id");
  CREATE INDEX "pricing_tier_prices_variant_idx" ON "pricing_tier_prices" USING btree ("variant_id");
  CREATE INDEX "pricing_tier_prices_updated_at_idx" ON "pricing_tier_prices" USING btree ("updated_at");
  CREATE INDEX "pricing_tier_prices_created_at_idx" ON "pricing_tier_prices" USING btree ("created_at");
  CREATE UNIQUE INDEX "pricing_tier_prices_tier_variant_unique" ON "pricing_tier_prices" USING btree ("pricing_tier_id","variant_id");
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_pricing_tier_id_pricing_tiers_id_fk" FOREIGN KEY ("pricing_tier_id") REFERENCES "public"."pricing_tiers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pricing_tiers_fk" FOREIGN KEY ("pricing_tiers_id") REFERENCES "public"."pricing_tiers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pricing_tier_prices_fk" FOREIGN KEY ("pricing_tier_prices_id") REFERENCES "public"."pricing_tier_prices"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "order_items_pricing_tier_idx" ON "order_items" USING btree ("pricing_tier_id");
  CREATE INDEX "payload_locked_documents_rels_pricing_tiers_id_idx" ON "payload_locked_documents_rels" USING btree ("pricing_tiers_id");
  CREATE INDEX "payload_locked_documents_rels_pricing_tier_prices_id_idx" ON "payload_locked_documents_rels" USING btree ("pricing_tier_prices_id");

  ALTER TABLE pricing_tiers
    ADD CONSTRAINT pricing_tiers_minimum_check CHECK (
      minimum_quantity >= 1
      AND minimum_quantity = trunc(minimum_quantity)
      AND minimum_quantity <= 9007199254740991
    ),
    ADD CONSTRAINT pricing_tiers_range_check CHECK (
      maximum_quantity IS NULL OR (
        maximum_quantity >= minimum_quantity
        AND maximum_quantity = trunc(maximum_quantity)
        AND maximum_quantity <= 9007199254740991
      )
    );
  ALTER TABLE pricing_tier_prices
    ADD CONSTRAINT pricing_tier_prices_unit_price_check CHECK (
      unit_price >= 0
      AND unit_price = trunc(unit_price)
      AND unit_price <= 9007199254740991
    );

  UPDATE order_items
  SET pricing_snapshot_source = 'base',
      pricing_snapshot_base_unit_price = unit_price,
      pricing_snapshot_effective_unit_price = unit_price
  WHERE pricing_snapshot_source IS NULL;

  CREATE FUNCTION lock_pricing_product(target_product_id integer)
  RETURNS void LANGUAGE plpgsql AS $$
  BEGIN
    PERFORM id FROM products WHERE id = target_product_id FOR UPDATE;
    PERFORM pg_advisory_xact_lock(70101, target_product_id);
  END;
  $$;

  CREATE FUNCTION enforce_pricing_tier_overlap()
  RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.product_id <> OLD.product_id THEN
      RAISE EXCEPTION 'cannot reparent a pricing tier with prices' USING ERRCODE = '23514';
    END IF;
    PERFORM lock_pricing_product(NEW.product_id);
    IF NEW.active AND EXISTS (
      SELECT 1 FROM pricing_tiers tier
      WHERE tier.product_id = NEW.product_id
        AND tier.active
        AND tier.id <> COALESCE(NEW.id, 0)
        AND tier.minimum_quantity <= COALESCE(NEW.maximum_quantity, 9007199254740991)
        AND NEW.minimum_quantity <= COALESCE(tier.maximum_quantity, 9007199254740991)
    ) THEN
      RAISE EXCEPTION 'active pricing tier ranges overlap' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END;
  $$;
  CREATE TRIGGER pricing_tiers_prevent_overlap
    BEFORE INSERT OR UPDATE ON pricing_tiers
    FOR EACH ROW EXECUTE FUNCTION enforce_pricing_tier_overlap();

  CREATE FUNCTION enforce_complete_pricing_tier()
  RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF NEW.active AND (
      NEW.id IS NULL OR EXISTS (
        SELECT 1 FROM product_variants variant
        WHERE variant.product_id = NEW.product_id
          AND variant.active
          AND NOT EXISTS (
            SELECT 1 FROM pricing_tier_prices price
            WHERE price.pricing_tier_id = NEW.id
              AND price.variant_id = variant.id
          )
      )
    ) THEN
      RAISE EXCEPTION 'active pricing tier is missing variant prices' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END;
  $$;
  CREATE TRIGGER pricing_tiers_require_complete_prices
    BEFORE INSERT OR UPDATE ON pricing_tiers
    FOR EACH ROW EXECUTE FUNCTION enforce_complete_pricing_tier();

  CREATE FUNCTION enforce_active_variant_tier_prices()
  RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.product_id <> OLD.product_id THEN
      RAISE EXCEPTION 'cannot reparent a variant with tier prices' USING ERRCODE = '23514';
    END IF;
    IF NEW.active THEN
      PERFORM lock_pricing_product(NEW.product_id);
      IF EXISTS (
        SELECT 1 FROM pricing_tiers tier
        WHERE tier.product_id = NEW.product_id
          AND tier.active
          AND (
            NEW.id IS NULL OR NOT EXISTS (
              SELECT 1 FROM pricing_tier_prices price
              WHERE price.pricing_tier_id = tier.id
                AND price.variant_id = NEW.id
            )
          )
      ) THEN
        RAISE EXCEPTION 'active variant is missing tier prices' USING ERRCODE = '23514';
      END IF;
    END IF;
    RETURN NEW;
  END;
  $$;
  CREATE TRIGGER product_variants_require_active_tier_prices
    BEFORE INSERT OR UPDATE ON product_variants
    FOR EACH ROW EXECUTE FUNCTION enforce_active_variant_tier_prices();

  CREATE FUNCTION enforce_pricing_tier_price_integrity()
  RETURNS trigger LANGUAGE plpgsql AS $$
  DECLARE
    tier_product_id integer;
    variant_product_id integer;
    tier_is_active boolean;
    variant_is_active boolean;
  BEGIN
    IF TG_OP = 'UPDATE' AND (
      NEW.pricing_tier_id <> OLD.pricing_tier_id OR NEW.variant_id <> OLD.variant_id
    ) THEN
      RAISE EXCEPTION 'pricing tier price relationships are immutable' USING ERRCODE = '23514';
    END IF;

    SELECT product_id INTO tier_product_id
    FROM pricing_tiers
    WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.pricing_tier_id ELSE NEW.pricing_tier_id END;
    PERFORM lock_pricing_product(tier_product_id);
    SELECT product_id, active INTO tier_product_id, tier_is_active
    FROM pricing_tiers
    WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.pricing_tier_id ELSE NEW.pricing_tier_id END;
    SELECT product_id, active INTO variant_product_id, variant_is_active
    FROM product_variants
    WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.variant_id ELSE NEW.variant_id END;

    IF TG_OP = 'DELETE' THEN
      IF tier_is_active AND variant_is_active THEN
        RAISE EXCEPTION 'cannot remove a required active tier price' USING ERRCODE = '23514';
      END IF;
      RETURN OLD;
    END IF;
    IF tier_product_id IS DISTINCT FROM variant_product_id THEN
      RAISE EXCEPTION 'pricing tier and variant products do not match' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END;
  $$;
  CREATE TRIGGER pricing_tier_prices_enforce_integrity
    BEFORE INSERT OR UPDATE OR DELETE ON pricing_tier_prices
    FOR EACH ROW EXECUTE FUNCTION enforce_pricing_tier_price_integrity();`)
}

export async function down(): Promise<void> {
  throw new Error('No destructive down migration is provided for tier pricing.')
}
