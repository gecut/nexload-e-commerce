import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_staff_role" AS ENUM('admin', 'employee');
  CREATE TYPE "public"."enum_staff_status" AS ENUM('active', 'disabled');
  CREATE TYPE "public"."enum_customers_status" AS ENUM('active', 'locked', 'disabled');
  CREATE TYPE "public"."enum_service_accounts_scopes" AS ENUM('catalog:read', 'commerce:write', 'content:read', 'health:diagnostics', 'payments:verify');
  CREATE TYPE "public"."enum_auth_challenges_purpose" AS ENUM('login', 'signup', 'change-password', 'reset-password');
  CREATE TYPE "public"."enum_products_status" AS ENUM('draft', 'published', 'retired');
  CREATE TYPE "public"."enum_carts_status" AS ENUM('active', 'converted', 'abandoned');
  CREATE TYPE "public"."enum_discounts_kind" AS ENUM('fixed', 'percentage');
  CREATE TYPE "public"."enum_discounts_scope" AS ENUM('all', 'products', 'categories');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('pending-payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_order_items_pricing_snapshot_source" AS ENUM('base', 'tier');
  CREATE TYPE "public"."enum_order_events_type" AS ENUM('placed', 'payment-attempted', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'expired', 'refunded');
  CREATE TYPE "public"."enum_order_events_actor_type" AS ENUM('customer', 'staff', 'service', 'system');
  CREATE TYPE "public"."enum_payments_status" AS ENUM('pending', 'paid', 'failed', 'partially-refunded', 'refunded');
  CREATE TYPE "public"."enum_payment_attempts_status" AS ENUM('created', 'redirected', 'verified', 'failed', 'expired');
  CREATE TYPE "public"."enum_payment_verifications_outcome" AS ENUM('succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_refunds_outcome" AS ENUM('succeeded', 'failed');
  CREATE TYPE "public"."enum_reviews_status" AS ENUM('pending', 'approved', 'rejected');
  CREATE TYPE "public"."enum_notifications_type" AS ENUM('order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-late-confirmed');
  CREATE TYPE "public"."enum_notification_deliveries_channel" AS ENUM('sms');
  CREATE TYPE "public"."enum_notification_deliveries_status" AS ENUM('pending', 'processing', 'sent', 'failed');
  CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_outbox_events_status" AS ENUM('pending', 'processing', 'delivered', 'failed');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'expirePendingOrders', 'deliverOutbox', 'projectNotifications', 'deliverNotificationsSms', 'schedulePublish');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'expirePendingOrders', 'deliverOutbox', 'projectNotifications', 'deliverNotificationsSms', 'schedulePublish');
  CREATE TABLE "staff_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "staff" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"first_name" varchar NOT NULL,
  	"last_name" varchar NOT NULL,
  	"role" "enum_staff_role" DEFAULT 'employee',
  	"status" "enum_staff_status" DEFAULT 'active',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar,
  	"username" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "customers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phone" varchar NOT NULL,
  	"password_hash" varchar,
  	"password_failed_attempts" numeric DEFAULT 0,
  	"password_lock_until" timestamp(3) with time zone,
  	"password_changed_at" timestamp(3) with time zone,
  	"first_name" varchar,
  	"last_name" varchar,
  	"status" "enum_customers_status" DEFAULT 'active',
  	"phone_verified_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "service_accounts_scopes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_service_accounts_scopes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "service_accounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"identifier" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar
  );
  
  CREATE TABLE "auth_challenges" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"token" varchar NOT NULL,
  	"customer_id" integer,
  	"phone" varchar NOT NULL,
  	"purpose" "enum_auth_challenges_purpose",
  	"code_hash" varchar NOT NULL,
  	"attempts" numeric DEFAULT 0,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"consumed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"caption" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"description" varchar,
  	"image_id" integer,
  	"parent_id" integer,
  	"active" boolean DEFAULT true,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"description" jsonb,
  	"status" "enum_products_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"published_by_id" integer,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "product_variants_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "product_variants" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"sku" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"price" numeric NOT NULL,
  	"compare_at_price" numeric,
  	"stock_quantity" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  
  CREATE TABLE "product_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"category_id" integer NOT NULL,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "product_media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"media_id" integer NOT NULL,
  	"sort_order" numeric DEFAULT 0,
  	"is_primary" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "product_tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id" integer NOT NULL,
  	"tag_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "addresses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"label" varchar,
  	"recipient_first_name" varchar NOT NULL,
  	"recipient_last_name" varchar NOT NULL,
  	"recipient_phone" varchar NOT NULL,
  	"province" varchar NOT NULL,
  	"city" varchar NOT NULL,
  	"postal_code" varchar NOT NULL,
  	"address_line" varchar NOT NULL,
  	"plaque" varchar NOT NULL,
  	"unit" varchar,
  	"is_default" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "carts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"status" "enum_carts_status" DEFAULT 'active',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cart_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cart_id" integer NOT NULL,
  	"variant_id" integer NOT NULL,
  	"quantity" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wishlist_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"product_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "shipping_methods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"price" numeric NOT NULL,
  	"free_above" numeric,
  	"active" boolean DEFAULT true,
  	"delivery_estimate" varchar NOT NULL,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "discounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"kind" "enum_discounts_kind",
  	"fixed_amount" numeric,
  	"basis_points" numeric,
  	"min_subtotal" numeric NOT NULL,
  	"max_discount" numeric,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"usage_limit" numeric,
  	"per_customer_limit" numeric,
  	"scope" "enum_discounts_scope" DEFAULT 'all' NOT NULL,
  	"active" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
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
  
  CREATE TABLE "discount_redemptions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"discount_id" integer NOT NULL,
  	"customer_id" integer NOT NULL,
  	"order_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"number" varchar NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"payment_deadline" timestamp(3) with time zone NOT NULL,
  	"stock_released_at" timestamp(3) with time zone,
  	"status" "enum_orders_status" DEFAULT 'pending-payment',
  	"subtotal" numeric NOT NULL,
  	"shipping_amount" numeric NOT NULL,
  	"discount_amount" numeric NOT NULL,
  	"final_amount" numeric NOT NULL,
  	"customer_snapshot_first_name" varchar NOT NULL,
  	"customer_snapshot_last_name" varchar NOT NULL,
  	"customer_snapshot_phone" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_first_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_last_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_phone" varchar NOT NULL,
  	"shipping_address_snapshot_province" varchar NOT NULL,
  	"shipping_address_snapshot_city" varchar NOT NULL,
  	"shipping_address_snapshot_postal_code" varchar NOT NULL,
  	"shipping_address_snapshot_address_line" varchar NOT NULL,
  	"shipping_address_snapshot_plaque" varchar NOT NULL,
  	"shipping_address_snapshot_unit" varchar,
  	"shipping_method_snapshot_code" varchar NOT NULL,
  	"shipping_method_snapshot_delivery_estimate" varchar NOT NULL,
  	"shipping_method_snapshot_free_above" numeric,
  	"shipping_method_snapshot_price" numeric NOT NULL,
  	"shipping_method_snapshot_title" varchar NOT NULL,
  	"discount_snapshot" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_items_product_snapshot_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "order_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"product_id" integer,
  	"variant_id" integer,
  	"quantity" numeric NOT NULL,
  	"unit_price" numeric NOT NULL,
  	"line_total" numeric NOT NULL,
  	"pricing_tier_id" integer,
  	"pricing_snapshot_source" "enum_order_items_pricing_snapshot_source" NOT NULL,
  	"pricing_snapshot_base_unit_price" numeric NOT NULL,
  	"pricing_snapshot_effective_unit_price" numeric NOT NULL,
  	"pricing_snapshot_tier_id" numeric,
  	"pricing_snapshot_minimum_quantity" numeric,
  	"pricing_snapshot_maximum_quantity" numeric,
  	"product_snapshot_product_id" varchar NOT NULL,
  	"product_snapshot_variant_id" varchar NOT NULL,
  	"product_snapshot_sku" varchar NOT NULL,
  	"product_snapshot_slug" varchar NOT NULL,
  	"product_snapshot_title" varchar NOT NULL,
  	"product_snapshot_variant_title" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"type" "enum_order_events_type",
  	"actor_type" "enum_order_events_actor_type",
  	"actor_id" varchar,
  	"actor_name" varchar NOT NULL,
  	"metadata" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"paid_amount" numeric NOT NULL,
  	"refunded_amount" numeric NOT NULL,
  	"status" "enum_payments_status" DEFAULT 'pending',
  	"paid_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_attempts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"payment_id" integer NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"provider" varchar NOT NULL,
  	"amount" numeric NOT NULL,
  	"authority" varchar,
  	"status" "enum_payment_attempts_status" DEFAULT 'created',
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_verifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"provider" varchar NOT NULL,
  	"provider_reference" varchar NOT NULL,
  	"outcome" "enum_payment_verifications_outcome",
  	"received_at" timestamp(3) with time zone NOT NULL,
  	"provider_data" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_refunds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"payment_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"provider_reference" varchar NOT NULL,
  	"outcome" "enum_payment_refunds_outcome",
  	"reason" varchar NOT NULL,
  	"restock" boolean DEFAULT false,
  	"recorded_by_id" integer NOT NULL,
  	"recorded_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"product_id" integer NOT NULL,
  	"order_item_id" integer NOT NULL,
  	"verified_purchase" boolean DEFAULT true,
  	"rating" numeric NOT NULL,
  	"title" varchar,
  	"body" varchar NOT NULL,
  	"status" "enum_reviews_status" DEFAULT 'pending',
  	"moderated_by_id" integer,
  	"moderated_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"order_id" integer,
  	"type" "enum_notifications_type" NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"action_url" varchar,
  	"event_key" varchar NOT NULL,
  	"read_at" timestamp(3) with time zone,
  	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notification_deliveries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"notification_id" integer NOT NULL,
  	"channel" "enum_notification_deliveries_channel" DEFAULT 'sms' NOT NULL,
  	"recipient" varchar NOT NULL,
  	"provider" varchar NOT NULL,
  	"status" "enum_notification_deliveries_status" DEFAULT 'pending' NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"claimed_at" timestamp(3) with time zone,
  	"claimed_by" varchar,
  	"next_attempt_at" timestamp(3) with time zone,
  	"provider_reference" varchar,
  	"last_error" varchar,
  	"sent_at" timestamp(3) with time zone,
  	"failed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "article_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"description" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"title" varchar,
  	"slug" varchar,
  	"slug_lock" boolean DEFAULT true,
  	"excerpt" varchar,
  	"content" jsonb,
  	"featured_image_id" integer,
  	"author_id" integer,
  	"published_at" timestamp(3) with time zone,
  	"published_by_id" integer,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_category_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_slug_lock" boolean DEFAULT true,
  	"version_excerpt" varchar,
  	"version_content" jsonb,
  	"version_featured_image_id" integer,
  	"version_author_id" integer,
  	"version_published_at" timestamp(3) with time zone,
  	"version_published_by_id" integer,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__articles_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"slug_lock" boolean DEFAULT true,
  	"content" jsonb,
  	"published_at" timestamp(3) with time zone,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_slug_lock" boolean DEFAULT true,
  	"version_content" jsonb,
  	"version_published_at" timestamp(3) with time zone,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "faqs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" jsonb,
  	"sort_order" numeric DEFAULT 0,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "outbox_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" varchar NOT NULL,
  	"aggregate" varchar NOT NULL,
  	"aggregate_id" varchar,
  	"payload" jsonb,
  	"attempts" numeric DEFAULT 0,
  	"status" "enum_outbox_events_status" DEFAULT 'pending',
  	"next_attempt_at" timestamp(3) with time zone NOT NULL,
  	"claimed_at" timestamp(3) with time zone,
  	"claimed_by" varchar,
  	"delivered_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_jobs_log" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"executed_at" timestamp(3) with time zone NOT NULL,
  	"completed_at" timestamp(3) with time zone NOT NULL,
  	"task_slug" "enum_payload_jobs_log_task_slug" NOT NULL,
  	"task_i_d" varchar NOT NULL,
  	"input" jsonb,
  	"output" jsonb,
  	"state" "enum_payload_jobs_log_state" NOT NULL,
  	"error" jsonb
  );
  
  CREATE TABLE "payload_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"input" jsonb,
  	"completed_at" timestamp(3) with time zone,
  	"total_tried" numeric DEFAULT 0,
  	"has_error" boolean DEFAULT false,
  	"error" jsonb,
  	"task_slug" "enum_payload_jobs_task_slug",
  	"queue" varchar DEFAULT 'default',
  	"wait_until" timestamp(3) with time zone,
  	"processing" boolean DEFAULT false,
  	"meta" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"staff_id" integer,
  	"customers_id" integer,
  	"service_accounts_id" integer,
  	"auth_challenges_id" integer,
  	"media_id" integer,
  	"categories_id" integer,
  	"products_id" integer,
  	"product_variants_id" integer,
  	"pricing_tiers_id" integer,
  	"pricing_tier_prices_id" integer,
  	"product_categories_id" integer,
  	"product_media_id" integer,
  	"tags_id" integer,
  	"product_tags_id" integer,
  	"addresses_id" integer,
  	"carts_id" integer,
  	"cart_items_id" integer,
  	"wishlist_items_id" integer,
  	"shipping_methods_id" integer,
  	"discounts_id" integer,
  	"discount_products_id" integer,
  	"discount_categories_id" integer,
  	"discount_redemptions_id" integer,
  	"orders_id" integer,
  	"order_items_id" integer,
  	"order_events_id" integer,
  	"payments_id" integer,
  	"payment_attempts_id" integer,
  	"payment_verifications_id" integer,
  	"payment_refunds_id" integer,
  	"reviews_id" integer,
  	"notifications_id" integer,
  	"notification_deliveries_id" integer,
  	"article_categories_id" integer,
  	"articles_id" integer,
  	"pages_id" integer,
  	"faqs_id" integer,
  	"outbox_events_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"staff_id" integer,
  	"service_accounts_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "navigation_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"new_tab" boolean DEFAULT false,
  	"url" varchar NOT NULL,
  	"sort_order" numeric DEFAULT 0
  );
  
  CREATE TABLE "navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "store_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"store_name" varchar NOT NULL,
  	"support_phone" varchar,
  	"support_email" varchar,
  	"default_seo_title" varchar,
  	"default_seo_description" varchar,
  	"order_number_prefix" varchar DEFAULT 'NX' NOT NULL,
  	"payment_timeout_minutes" numeric DEFAULT 15,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_jobs_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"stats" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "staff_sessions" ADD CONSTRAINT "staff_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "service_accounts_scopes" ADD CONSTRAINT "service_accounts_scopes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "auth_challenges" ADD CONSTRAINT "auth_challenges_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_published_by_id_staff_id_fk" FOREIGN KEY ("published_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_variants_options" ADD CONSTRAINT "product_variants_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pricing_tiers" ADD CONSTRAINT "pricing_tiers_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pricing_tier_prices" ADD CONSTRAINT "pricing_tier_prices_pricing_tier_id_pricing_tiers_id_fk" FOREIGN KEY ("pricing_tier_id") REFERENCES "public"."pricing_tiers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pricing_tier_prices" ADD CONSTRAINT "pricing_tier_prices_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_media" ADD CONSTRAINT "product_media_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_media" ADD CONSTRAINT "product_media_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_tags" ADD CONSTRAINT "product_tags_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_tags" ADD CONSTRAINT "product_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "addresses" ADD CONSTRAINT "addresses_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carts" ADD CONSTRAINT "carts_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cart_id_carts_id_fk" FOREIGN KEY ("cart_id") REFERENCES "public"."carts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_products" ADD CONSTRAINT "discount_products_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_products" ADD CONSTRAINT "discount_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_categories" ADD CONSTRAINT "discount_categories_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_categories" ADD CONSTRAINT "discount_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_redemptions" ADD CONSTRAINT "discount_redemptions_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_redemptions" ADD CONSTRAINT "discount_redemptions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_redemptions" ADD CONSTRAINT "discount_redemptions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items_product_snapshot_options" ADD CONSTRAINT "order_items_product_snapshot_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_pricing_tier_id_pricing_tiers_id_fk" FOREIGN KEY ("pricing_tier_id") REFERENCES "public"."pricing_tiers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_events" ADD CONSTRAINT "order_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_verifications" ADD CONSTRAINT "payment_verifications_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_recorded_by_id_staff_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_moderated_by_id_staff_id_fk" FOREIGN KEY ("moderated_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_article_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."article_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_author_id_staff_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_published_by_id_staff_id_fk" FOREIGN KEY ("published_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_category_id_article_categories_id_fk" FOREIGN KEY ("version_category_id") REFERENCES "public"."article_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_author_id_staff_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_published_by_id_staff_id_fk" FOREIGN KEY ("version_published_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customers_fk" FOREIGN KEY ("customers_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_service_accounts_fk" FOREIGN KEY ("service_accounts_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_auth_challenges_fk" FOREIGN KEY ("auth_challenges_id") REFERENCES "public"."auth_challenges"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_variants_fk" FOREIGN KEY ("product_variants_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pricing_tiers_fk" FOREIGN KEY ("pricing_tiers_id") REFERENCES "public"."pricing_tiers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pricing_tier_prices_fk" FOREIGN KEY ("pricing_tier_prices_id") REFERENCES "public"."pricing_tier_prices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_categories_fk" FOREIGN KEY ("product_categories_id") REFERENCES "public"."product_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_media_fk" FOREIGN KEY ("product_media_id") REFERENCES "public"."product_media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_tags_fk" FOREIGN KEY ("product_tags_id") REFERENCES "public"."product_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_addresses_fk" FOREIGN KEY ("addresses_id") REFERENCES "public"."addresses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_carts_fk" FOREIGN KEY ("carts_id") REFERENCES "public"."carts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cart_items_fk" FOREIGN KEY ("cart_items_id") REFERENCES "public"."cart_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wishlist_items_fk" FOREIGN KEY ("wishlist_items_id") REFERENCES "public"."wishlist_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_shipping_methods_fk" FOREIGN KEY ("shipping_methods_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discounts_fk" FOREIGN KEY ("discounts_id") REFERENCES "public"."discounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discount_products_fk" FOREIGN KEY ("discount_products_id") REFERENCES "public"."discount_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discount_categories_fk" FOREIGN KEY ("discount_categories_id") REFERENCES "public"."discount_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discount_redemptions_fk" FOREIGN KEY ("discount_redemptions_id") REFERENCES "public"."discount_redemptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_items_fk" FOREIGN KEY ("order_items_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_events_fk" FOREIGN KEY ("order_events_id") REFERENCES "public"."order_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payments_fk" FOREIGN KEY ("payments_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_attempts_fk" FOREIGN KEY ("payment_attempts_id") REFERENCES "public"."payment_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_verifications_fk" FOREIGN KEY ("payment_verifications_id") REFERENCES "public"."payment_verifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_refunds_fk" FOREIGN KEY ("payment_refunds_id") REFERENCES "public"."payment_refunds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notifications_fk" FOREIGN KEY ("notifications_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_deliveries_fk" FOREIGN KEY ("notification_deliveries_id") REFERENCES "public"."notification_deliveries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_article_categories_fk" FOREIGN KEY ("article_categories_id") REFERENCES "public"."article_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_outbox_events_fk" FOREIGN KEY ("outbox_events_id") REFERENCES "public"."outbox_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_service_accounts_fk" FOREIGN KEY ("service_accounts_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_items" ADD CONSTRAINT "navigation_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "staff_sessions_order_idx" ON "staff_sessions" USING btree ("_order");
  CREATE INDEX "staff_sessions_parent_id_idx" ON "staff_sessions" USING btree ("_parent_id");
  CREATE INDEX "staff_role_idx" ON "staff" USING btree ("role");
  CREATE INDEX "staff_status_idx" ON "staff" USING btree ("status");
  CREATE INDEX "staff_updated_at_idx" ON "staff" USING btree ("updated_at");
  CREATE INDEX "staff_created_at_idx" ON "staff" USING btree ("created_at");
  CREATE UNIQUE INDEX "staff_username_idx" ON "staff" USING btree ("username");
  CREATE UNIQUE INDEX "customers_phone_idx" ON "customers" USING btree ("phone");
  CREATE INDEX "customers_status_idx" ON "customers" USING btree ("status");
  CREATE INDEX "customers_updated_at_idx" ON "customers" USING btree ("updated_at");
  CREATE INDEX "customers_created_at_idx" ON "customers" USING btree ("created_at");
  CREATE INDEX "service_accounts_scopes_order_idx" ON "service_accounts_scopes" USING btree ("order");
  CREATE INDEX "service_accounts_scopes_parent_idx" ON "service_accounts_scopes" USING btree ("parent_id");
  CREATE UNIQUE INDEX "service_accounts_identifier_idx" ON "service_accounts" USING btree ("identifier");
  CREATE INDEX "service_accounts_active_idx" ON "service_accounts" USING btree ("active");
  CREATE INDEX "service_accounts_updated_at_idx" ON "service_accounts" USING btree ("updated_at");
  CREATE INDEX "service_accounts_created_at_idx" ON "service_accounts" USING btree ("created_at");
  CREATE UNIQUE INDEX "auth_challenges_token_idx" ON "auth_challenges" USING btree ("token");
  CREATE INDEX "auth_challenges_customer_idx" ON "auth_challenges" USING btree ("customer_id");
  CREATE INDEX "auth_challenges_purpose_idx" ON "auth_challenges" USING btree ("purpose");
  CREATE INDEX "auth_challenges_expires_at_idx" ON "auth_challenges" USING btree ("expires_at");
  CREATE INDEX "auth_challenges_updated_at_idx" ON "auth_challenges" USING btree ("updated_at");
  CREATE INDEX "auth_challenges_created_at_idx" ON "auth_challenges" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_image_idx" ON "categories" USING btree ("image_id");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "categories_active_idx" ON "categories" USING btree ("active");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");
  CREATE INDEX "products_status_idx" ON "products" USING btree ("status");
  CREATE INDEX "products_published_by_idx" ON "products" USING btree ("published_by_id");
  CREATE INDEX "products_updated_at_idx" ON "products" USING btree ("updated_at");
  CREATE INDEX "products_created_at_idx" ON "products" USING btree ("created_at");
  CREATE INDEX "product_variants_options_order_idx" ON "product_variants_options" USING btree ("_order");
  CREATE INDEX "product_variants_options_parent_id_idx" ON "product_variants_options" USING btree ("_parent_id");
  CREATE INDEX "product_variants_product_idx" ON "product_variants" USING btree ("product_id");
  CREATE UNIQUE INDEX "product_variants_sku_idx" ON "product_variants" USING btree ("sku");
  CREATE INDEX "product_variants_stock_quantity_idx" ON "product_variants" USING btree ("stock_quantity");
  CREATE INDEX "product_variants_active_idx" ON "product_variants" USING btree ("active");
  CREATE INDEX "product_variants_updated_at_idx" ON "product_variants" USING btree ("updated_at");
  CREATE INDEX "product_variants_created_at_idx" ON "product_variants" USING btree ("created_at");
  CREATE INDEX "pricing_tiers_product_idx" ON "pricing_tiers" USING btree ("product_id");
  CREATE INDEX "pricing_tiers_minimum_quantity_idx" ON "pricing_tiers" USING btree ("minimum_quantity");
  CREATE INDEX "pricing_tiers_active_idx" ON "pricing_tiers" USING btree ("active");
  CREATE INDEX "pricing_tiers_updated_at_idx" ON "pricing_tiers" USING btree ("updated_at");
  CREATE INDEX "pricing_tiers_created_at_idx" ON "pricing_tiers" USING btree ("created_at");
  CREATE UNIQUE INDEX "product_minimumQuantity_idx" ON "pricing_tiers" USING btree ("product_id","minimum_quantity");
  CREATE INDEX "pricing_tier_prices_pricing_tier_idx" ON "pricing_tier_prices" USING btree ("pricing_tier_id");
  CREATE INDEX "pricing_tier_prices_variant_idx" ON "pricing_tier_prices" USING btree ("variant_id");
  CREATE INDEX "pricing_tier_prices_updated_at_idx" ON "pricing_tier_prices" USING btree ("updated_at");
  CREATE INDEX "pricing_tier_prices_created_at_idx" ON "pricing_tier_prices" USING btree ("created_at");
  CREATE UNIQUE INDEX "pricingTier_variant_idx" ON "pricing_tier_prices" USING btree ("pricing_tier_id","variant_id");
  CREATE INDEX "product_categories_product_idx" ON "product_categories" USING btree ("product_id");
  CREATE INDEX "product_categories_category_idx" ON "product_categories" USING btree ("category_id");
  CREATE INDEX "product_categories_updated_at_idx" ON "product_categories" USING btree ("updated_at");
  CREATE INDEX "product_categories_created_at_idx" ON "product_categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "product_category_idx" ON "product_categories" USING btree ("product_id","category_id");
  CREATE INDEX "product_media_product_idx" ON "product_media" USING btree ("product_id");
  CREATE INDEX "product_media_media_idx" ON "product_media" USING btree ("media_id");
  CREATE INDEX "product_media_is_primary_idx" ON "product_media" USING btree ("is_primary");
  CREATE INDEX "product_media_updated_at_idx" ON "product_media" USING btree ("updated_at");
  CREATE INDEX "product_media_created_at_idx" ON "product_media" USING btree ("created_at");
  CREATE UNIQUE INDEX "product_media_idx" ON "product_media" USING btree ("product_id","media_id");
  CREATE UNIQUE INDEX "tags_slug_idx" ON "tags" USING btree ("slug");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE INDEX "product_tags_product_idx" ON "product_tags" USING btree ("product_id");
  CREATE INDEX "product_tags_tag_idx" ON "product_tags" USING btree ("tag_id");
  CREATE INDEX "product_tags_updated_at_idx" ON "product_tags" USING btree ("updated_at");
  CREATE INDEX "product_tags_created_at_idx" ON "product_tags" USING btree ("created_at");
  CREATE UNIQUE INDEX "product_tag_idx" ON "product_tags" USING btree ("product_id","tag_id");
  CREATE INDEX "addresses_customer_idx" ON "addresses" USING btree ("customer_id");
  CREATE INDEX "addresses_is_default_idx" ON "addresses" USING btree ("is_default");
  CREATE INDEX "addresses_updated_at_idx" ON "addresses" USING btree ("updated_at");
  CREATE INDEX "addresses_created_at_idx" ON "addresses" USING btree ("created_at");
  CREATE INDEX "customer_isDefault_idx" ON "addresses" USING btree ("customer_id","is_default");
  CREATE INDEX "carts_customer_idx" ON "carts" USING btree ("customer_id");
  CREATE INDEX "carts_status_idx" ON "carts" USING btree ("status");
  CREATE INDEX "carts_updated_at_idx" ON "carts" USING btree ("updated_at");
  CREATE INDEX "carts_created_at_idx" ON "carts" USING btree ("created_at");
  CREATE INDEX "cart_items_cart_idx" ON "cart_items" USING btree ("cart_id");
  CREATE INDEX "cart_items_variant_idx" ON "cart_items" USING btree ("variant_id");
  CREATE INDEX "cart_items_updated_at_idx" ON "cart_items" USING btree ("updated_at");
  CREATE INDEX "cart_items_created_at_idx" ON "cart_items" USING btree ("created_at");
  CREATE UNIQUE INDEX "cart_variant_idx" ON "cart_items" USING btree ("cart_id","variant_id");
  CREATE INDEX "wishlist_items_customer_idx" ON "wishlist_items" USING btree ("customer_id");
  CREATE INDEX "wishlist_items_product_idx" ON "wishlist_items" USING btree ("product_id");
  CREATE INDEX "wishlist_items_updated_at_idx" ON "wishlist_items" USING btree ("updated_at");
  CREATE INDEX "wishlist_items_created_at_idx" ON "wishlist_items" USING btree ("created_at");
  CREATE UNIQUE INDEX "customer_product_idx" ON "wishlist_items" USING btree ("customer_id","product_id");
  CREATE UNIQUE INDEX "shipping_methods_code_idx" ON "shipping_methods" USING btree ("code");
  CREATE INDEX "shipping_methods_active_idx" ON "shipping_methods" USING btree ("active");
  CREATE INDEX "shipping_methods_sort_order_idx" ON "shipping_methods" USING btree ("sort_order");
  CREATE INDEX "shipping_methods_updated_at_idx" ON "shipping_methods" USING btree ("updated_at");
  CREATE INDEX "shipping_methods_created_at_idx" ON "shipping_methods" USING btree ("created_at");
  CREATE UNIQUE INDEX "discounts_code_idx" ON "discounts" USING btree ("code");
  CREATE INDEX "discounts_starts_at_idx" ON "discounts" USING btree ("starts_at");
  CREATE INDEX "discounts_ends_at_idx" ON "discounts" USING btree ("ends_at");
  CREATE INDEX "discounts_scope_idx" ON "discounts" USING btree ("scope");
  CREATE INDEX "discounts_active_idx" ON "discounts" USING btree ("active");
  CREATE INDEX "discounts_updated_at_idx" ON "discounts" USING btree ("updated_at");
  CREATE INDEX "discounts_created_at_idx" ON "discounts" USING btree ("created_at");
  CREATE INDEX "discount_products_discount_idx" ON "discount_products" USING btree ("discount_id");
  CREATE INDEX "discount_products_product_idx" ON "discount_products" USING btree ("product_id");
  CREATE INDEX "discount_products_updated_at_idx" ON "discount_products" USING btree ("updated_at");
  CREATE INDEX "discount_products_created_at_idx" ON "discount_products" USING btree ("created_at");
  CREATE UNIQUE INDEX "discount_product_idx" ON "discount_products" USING btree ("discount_id","product_id");
  CREATE INDEX "discount_categories_discount_idx" ON "discount_categories" USING btree ("discount_id");
  CREATE INDEX "discount_categories_category_idx" ON "discount_categories" USING btree ("category_id");
  CREATE INDEX "discount_categories_updated_at_idx" ON "discount_categories" USING btree ("updated_at");
  CREATE INDEX "discount_categories_created_at_idx" ON "discount_categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "discount_category_idx" ON "discount_categories" USING btree ("discount_id","category_id");
  CREATE INDEX "discount_redemptions_discount_idx" ON "discount_redemptions" USING btree ("discount_id");
  CREATE INDEX "discount_redemptions_customer_idx" ON "discount_redemptions" USING btree ("customer_id");
  CREATE INDEX "discount_redemptions_order_idx" ON "discount_redemptions" USING btree ("order_id");
  CREATE INDEX "discount_redemptions_updated_at_idx" ON "discount_redemptions" USING btree ("updated_at");
  CREATE INDEX "discount_redemptions_created_at_idx" ON "discount_redemptions" USING btree ("created_at");
  CREATE UNIQUE INDEX "discount_order_idx" ON "discount_redemptions" USING btree ("discount_id","order_id");
  CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id");
  CREATE UNIQUE INDEX "orders_number_idx" ON "orders" USING btree ("number");
  CREATE INDEX "orders_idempotency_key_idx" ON "orders" USING btree ("idempotency_key");
  CREATE INDEX "orders_payment_deadline_idx" ON "orders" USING btree ("payment_deadline");
  CREATE INDEX "orders_stock_released_at_idx" ON "orders" USING btree ("stock_released_at");
  CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE UNIQUE INDEX "customer_idempotencyKey_idx" ON "orders" USING btree ("customer_id","idempotency_key");
  CREATE INDEX "order_items_product_snapshot_options_order_idx" ON "order_items_product_snapshot_options" USING btree ("_order");
  CREATE INDEX "order_items_product_snapshot_options_parent_id_idx" ON "order_items_product_snapshot_options" USING btree ("_parent_id");
  CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");
  CREATE INDEX "order_items_product_idx" ON "order_items" USING btree ("product_id");
  CREATE INDEX "order_items_variant_idx" ON "order_items" USING btree ("variant_id");
  CREATE INDEX "order_items_pricing_tier_idx" ON "order_items" USING btree ("pricing_tier_id");
  CREATE INDEX "order_items_updated_at_idx" ON "order_items" USING btree ("updated_at");
  CREATE INDEX "order_items_created_at_idx" ON "order_items" USING btree ("created_at");
  CREATE INDEX "order_events_order_idx" ON "order_events" USING btree ("order_id");
  CREATE INDEX "order_events_type_idx" ON "order_events" USING btree ("type");
  CREATE INDEX "order_events_updated_at_idx" ON "order_events" USING btree ("updated_at");
  CREATE INDEX "order_events_created_at_idx" ON "order_events" USING btree ("created_at");
  CREATE UNIQUE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");
  CREATE INDEX "payments_status_idx" ON "payments" USING btree ("status");
  CREATE INDEX "payments_updated_at_idx" ON "payments" USING btree ("updated_at");
  CREATE INDEX "payments_created_at_idx" ON "payments" USING btree ("created_at");
  CREATE INDEX "payment_attempts_payment_idx" ON "payment_attempts" USING btree ("payment_id");
  CREATE INDEX "payment_attempts_idempotency_key_idx" ON "payment_attempts" USING btree ("idempotency_key");
  CREATE INDEX "payment_attempts_provider_idx" ON "payment_attempts" USING btree ("provider");
  CREATE UNIQUE INDEX "payment_attempts_authority_idx" ON "payment_attempts" USING btree ("authority");
  CREATE INDEX "payment_attempts_status_idx" ON "payment_attempts" USING btree ("status");
  CREATE INDEX "payment_attempts_expires_at_idx" ON "payment_attempts" USING btree ("expires_at");
  CREATE INDEX "payment_attempts_updated_at_idx" ON "payment_attempts" USING btree ("updated_at");
  CREATE INDEX "payment_attempts_created_at_idx" ON "payment_attempts" USING btree ("created_at");
  CREATE UNIQUE INDEX "payment_idempotencyKey_idx" ON "payment_attempts" USING btree ("payment_id","idempotency_key");
  CREATE INDEX "payment_verifications_attempt_idx" ON "payment_verifications" USING btree ("attempt_id");
  CREATE INDEX "payment_verifications_provider_idx" ON "payment_verifications" USING btree ("provider");
  CREATE INDEX "payment_verifications_provider_reference_idx" ON "payment_verifications" USING btree ("provider_reference");
  CREATE INDEX "payment_verifications_received_at_idx" ON "payment_verifications" USING btree ("received_at");
  CREATE INDEX "payment_verifications_updated_at_idx" ON "payment_verifications" USING btree ("updated_at");
  CREATE INDEX "payment_verifications_created_at_idx" ON "payment_verifications" USING btree ("created_at");
  CREATE UNIQUE INDEX "provider_providerReference_idx" ON "payment_verifications" USING btree ("provider","provider_reference");
  CREATE INDEX "payment_refunds_payment_idx" ON "payment_refunds" USING btree ("payment_id");
  CREATE UNIQUE INDEX "payment_refunds_provider_reference_idx" ON "payment_refunds" USING btree ("provider_reference");
  CREATE INDEX "payment_refunds_outcome_idx" ON "payment_refunds" USING btree ("outcome");
  CREATE INDEX "payment_refunds_recorded_by_idx" ON "payment_refunds" USING btree ("recorded_by_id");
  CREATE INDEX "payment_refunds_updated_at_idx" ON "payment_refunds" USING btree ("updated_at");
  CREATE INDEX "payment_refunds_created_at_idx" ON "payment_refunds" USING btree ("created_at");
  CREATE INDEX "reviews_customer_idx" ON "reviews" USING btree ("customer_id");
  CREATE INDEX "reviews_product_idx" ON "reviews" USING btree ("product_id");
  CREATE INDEX "reviews_order_item_idx" ON "reviews" USING btree ("order_item_id");
  CREATE INDEX "reviews_status_idx" ON "reviews" USING btree ("status");
  CREATE INDEX "reviews_moderated_by_idx" ON "reviews" USING btree ("moderated_by_id");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE UNIQUE INDEX "customer_product_1_idx" ON "reviews" USING btree ("customer_id","product_id");
  CREATE INDEX "notifications_customer_idx" ON "notifications" USING btree ("customer_id");
  CREATE INDEX "notifications_order_idx" ON "notifications" USING btree ("order_id");
  CREATE INDEX "notifications_type_idx" ON "notifications" USING btree ("type");
  CREATE UNIQUE INDEX "notifications_event_key_idx" ON "notifications" USING btree ("event_key");
  CREATE INDEX "notifications_read_at_idx" ON "notifications" USING btree ("read_at");
  CREATE INDEX "notifications_updated_at_idx" ON "notifications" USING btree ("updated_at");
  CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");
  CREATE INDEX "notification_deliveries_notification_idx" ON "notification_deliveries" USING btree ("notification_id");
  CREATE INDEX "notification_deliveries_channel_idx" ON "notification_deliveries" USING btree ("channel");
  CREATE INDEX "notification_deliveries_recipient_idx" ON "notification_deliveries" USING btree ("recipient");
  CREATE INDEX "notification_deliveries_provider_idx" ON "notification_deliveries" USING btree ("provider");
  CREATE INDEX "notification_deliveries_status_idx" ON "notification_deliveries" USING btree ("status");
  CREATE UNIQUE INDEX "notification_deliveries_idempotency_key_idx" ON "notification_deliveries" USING btree ("idempotency_key");
  CREATE INDEX "notification_deliveries_claimed_at_idx" ON "notification_deliveries" USING btree ("claimed_at");
  CREATE INDEX "notification_deliveries_next_attempt_at_idx" ON "notification_deliveries" USING btree ("next_attempt_at");
  CREATE INDEX "notification_deliveries_provider_reference_idx" ON "notification_deliveries" USING btree ("provider_reference");
  CREATE INDEX "notification_deliveries_sent_at_idx" ON "notification_deliveries" USING btree ("sent_at");
  CREATE INDEX "notification_deliveries_failed_at_idx" ON "notification_deliveries" USING btree ("failed_at");
  CREATE INDEX "notification_deliveries_updated_at_idx" ON "notification_deliveries" USING btree ("updated_at");
  CREATE INDEX "notification_deliveries_created_at_idx" ON "notification_deliveries" USING btree ("created_at");
  CREATE UNIQUE INDEX "article_categories_slug_idx" ON "article_categories" USING btree ("slug");
  CREATE INDEX "article_categories_active_idx" ON "article_categories" USING btree ("active");
  CREATE INDEX "article_categories_updated_at_idx" ON "article_categories" USING btree ("updated_at");
  CREATE INDEX "article_categories_created_at_idx" ON "article_categories" USING btree ("created_at");
  CREATE INDEX "articles_category_idx" ON "articles" USING btree ("category_id");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE INDEX "articles_featured_image_idx" ON "articles" USING btree ("featured_image_id");
  CREATE INDEX "articles_author_idx" ON "articles" USING btree ("author_id");
  CREATE INDEX "articles_published_at_idx" ON "articles" USING btree ("published_at");
  CREATE INDEX "articles_published_by_idx" ON "articles" USING btree ("published_by_id");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "articles" USING btree ("_status");
  CREATE INDEX "_articles_v_parent_idx" ON "_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_category_idx" ON "_articles_v" USING btree ("version_category_id");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "_articles_v" USING btree ("version_slug");
  CREATE INDEX "_articles_v_version_version_featured_image_idx" ON "_articles_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_articles_v_version_version_author_idx" ON "_articles_v" USING btree ("version_author_id");
  CREATE INDEX "_articles_v_version_version_published_at_idx" ON "_articles_v" USING btree ("version_published_at");
  CREATE INDEX "_articles_v_version_version_published_by_idx" ON "_articles_v" USING btree ("version_published_by_id");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_version_version__status_idx" ON "_articles_v" USING btree ("version__status");
  CREATE INDEX "_articles_v_created_at_idx" ON "_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "_articles_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_latest_idx" ON "_articles_v" USING btree ("latest");
  CREATE INDEX "_articles_v_autosave_idx" ON "_articles_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "faqs_sort_order_idx" ON "faqs" USING btree ("sort_order");
  CREATE INDEX "faqs_published_idx" ON "faqs" USING btree ("published");
  CREATE INDEX "faqs_updated_at_idx" ON "faqs" USING btree ("updated_at");
  CREATE INDEX "faqs_created_at_idx" ON "faqs" USING btree ("created_at");
  CREATE INDEX "outbox_events_type_idx" ON "outbox_events" USING btree ("type");
  CREATE INDEX "outbox_events_aggregate_idx" ON "outbox_events" USING btree ("aggregate");
  CREATE INDEX "outbox_events_aggregate_id_idx" ON "outbox_events" USING btree ("aggregate_id");
  CREATE INDEX "outbox_events_status_idx" ON "outbox_events" USING btree ("status");
  CREATE INDEX "outbox_events_next_attempt_at_idx" ON "outbox_events" USING btree ("next_attempt_at");
  CREATE INDEX "outbox_events_updated_at_idx" ON "outbox_events" USING btree ("updated_at");
  CREATE INDEX "outbox_events_created_at_idx" ON "outbox_events" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_jobs_log_order_idx" ON "payload_jobs_log" USING btree ("_order");
  CREATE INDEX "payload_jobs_log_parent_id_idx" ON "payload_jobs_log" USING btree ("_parent_id");
  CREATE INDEX "payload_jobs_completed_at_idx" ON "payload_jobs" USING btree ("completed_at");
  CREATE INDEX "payload_jobs_total_tried_idx" ON "payload_jobs" USING btree ("total_tried");
  CREATE INDEX "payload_jobs_has_error_idx" ON "payload_jobs" USING btree ("has_error");
  CREATE INDEX "payload_jobs_task_slug_idx" ON "payload_jobs" USING btree ("task_slug");
  CREATE INDEX "payload_jobs_queue_idx" ON "payload_jobs" USING btree ("queue");
  CREATE INDEX "payload_jobs_wait_until_idx" ON "payload_jobs" USING btree ("wait_until");
  CREATE INDEX "payload_jobs_processing_idx" ON "payload_jobs" USING btree ("processing");
  CREATE INDEX "payload_jobs_updated_at_idx" ON "payload_jobs" USING btree ("updated_at");
  CREATE INDEX "payload_jobs_created_at_idx" ON "payload_jobs" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_staff_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_id");
  CREATE INDEX "payload_locked_documents_rels_customers_id_idx" ON "payload_locked_documents_rels" USING btree ("customers_id");
  CREATE INDEX "payload_locked_documents_rels_service_accounts_id_idx" ON "payload_locked_documents_rels" USING btree ("service_accounts_id");
  CREATE INDEX "payload_locked_documents_rels_auth_challenges_id_idx" ON "payload_locked_documents_rels" USING btree ("auth_challenges_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_products_id_idx" ON "payload_locked_documents_rels" USING btree ("products_id");
  CREATE INDEX "payload_locked_documents_rels_product_variants_id_idx" ON "payload_locked_documents_rels" USING btree ("product_variants_id");
  CREATE INDEX "payload_locked_documents_rels_pricing_tiers_id_idx" ON "payload_locked_documents_rels" USING btree ("pricing_tiers_id");
  CREATE INDEX "payload_locked_documents_rels_pricing_tier_prices_id_idx" ON "payload_locked_documents_rels" USING btree ("pricing_tier_prices_id");
  CREATE INDEX "payload_locked_documents_rels_product_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("product_categories_id");
  CREATE INDEX "payload_locked_documents_rels_product_media_id_idx" ON "payload_locked_documents_rels" USING btree ("product_media_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_product_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("product_tags_id");
  CREATE INDEX "payload_locked_documents_rels_addresses_id_idx" ON "payload_locked_documents_rels" USING btree ("addresses_id");
  CREATE INDEX "payload_locked_documents_rels_carts_id_idx" ON "payload_locked_documents_rels" USING btree ("carts_id");
  CREATE INDEX "payload_locked_documents_rels_cart_items_id_idx" ON "payload_locked_documents_rels" USING btree ("cart_items_id");
  CREATE INDEX "payload_locked_documents_rels_wishlist_items_id_idx" ON "payload_locked_documents_rels" USING btree ("wishlist_items_id");
  CREATE INDEX "payload_locked_documents_rels_shipping_methods_id_idx" ON "payload_locked_documents_rels" USING btree ("shipping_methods_id");
  CREATE INDEX "payload_locked_documents_rels_discounts_id_idx" ON "payload_locked_documents_rels" USING btree ("discounts_id");
  CREATE INDEX "payload_locked_documents_rels_discount_products_id_idx" ON "payload_locked_documents_rels" USING btree ("discount_products_id");
  CREATE INDEX "payload_locked_documents_rels_discount_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("discount_categories_id");
  CREATE INDEX "payload_locked_documents_rels_discount_redemptions_id_idx" ON "payload_locked_documents_rels" USING btree ("discount_redemptions_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_order_items_id_idx" ON "payload_locked_documents_rels" USING btree ("order_items_id");
  CREATE INDEX "payload_locked_documents_rels_order_events_id_idx" ON "payload_locked_documents_rels" USING btree ("order_events_id");
  CREATE INDEX "payload_locked_documents_rels_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("payments_id");
  CREATE INDEX "payload_locked_documents_rels_payment_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_attempts_id");
  CREATE INDEX "payload_locked_documents_rels_payment_verifications_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_verifications_id");
  CREATE INDEX "payload_locked_documents_rels_payment_refunds_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_refunds_id");
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");
  CREATE INDEX "payload_locked_documents_rels_notifications_id_idx" ON "payload_locked_documents_rels" USING btree ("notifications_id");
  CREATE INDEX "payload_locked_documents_rels_notification_deliveries_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_deliveries_id");
  CREATE INDEX "payload_locked_documents_rels_article_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("article_categories_id");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_locked_documents_rels" USING btree ("faqs_id");
  CREATE INDEX "payload_locked_documents_rels_outbox_events_id_idx" ON "payload_locked_documents_rels" USING btree ("outbox_events_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_staff_id_idx" ON "payload_preferences_rels" USING btree ("staff_id");
  CREATE INDEX "payload_preferences_rels_service_accounts_id_idx" ON "payload_preferences_rels" USING btree ("service_accounts_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "navigation_items_order_idx" ON "navigation_items" USING btree ("_order");
  CREATE INDEX "navigation_items_parent_id_idx" ON "navigation_items" USING btree ("_parent_id");`)
  await db.execute(sql`
    CREATE SEQUENCE "commerce_order_number_seq" START WITH 1 INCREMENT BY 1;
    CREATE UNIQUE INDEX "addresses_one_default_per_customer_idx"
      ON "addresses" ("customer_id") WHERE "is_default" = true;
    CREATE UNIQUE INDEX "carts_one_active_per_customer_idx"
      ON "carts" ("customer_id") WHERE "status" = 'active';
    CREATE UNIQUE INDEX "product_media_one_primary_per_product_idx"
      ON "product_media" ("product_id") WHERE "is_primary" = true;
    CREATE INDEX "orders_customer_created_at_idx"
      ON "orders" ("customer_id", "created_at" DESC);
    CREATE INDEX "product_variants_product_active_price_idx"
      ON "product_variants" ("product_id", "price") WHERE "active" = true;
    CREATE INDEX "discounts_active_window_idx"
      ON "discounts" ("starts_at", "ends_at") WHERE "active" = true;
    CREATE INDEX "orders_pending_deadline_idx"
      ON "orders" ("payment_deadline") WHERE "status" = 'pending-payment';
    CREATE INDEX "outbox_events_processable_idx"
      ON "outbox_events" ("next_attempt_at", "created_at")
      WHERE "status" IN ('pending', 'failed', 'processing');
    CREATE INDEX "notification_deliveries_claimable_idx"
      ON "notification_deliveries" ("next_attempt_at", "created_at")
      WHERE "status" IN ('pending', 'processing');

    ALTER TABLE "staff" ADD CONSTRAINT "staff_username_e164_check"
      CHECK ("username" ~ '^[+]989[0-9]{9}$');
    ALTER TABLE "customers" ADD CONSTRAINT "customers_phone_e164_check"
      CHECK ("phone" ~ '^[+]989[0-9]{9}$');
    ALTER TABLE "addresses" ADD CONSTRAINT "addresses_phone_e164_check"
      CHECK ("recipient_phone" ~ '^[+]989[0-9]{9}$');
    ALTER TABLE "addresses" ADD CONSTRAINT "addresses_postal_code_check"
      CHECK ("postal_code" ~ '^[0-9]{10}$');
    ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_quantity_check"
      CHECK ("quantity" > 0 AND "quantity" = trunc("quantity"));
    ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check"
      CHECK ("rating" BETWEEN 1 AND 5 AND "rating" = trunc("rating"));
    ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_values_check"
      CHECK (
        "price" >= 0 AND "price" = trunc("price")
        AND "stock_quantity" >= 0 AND "stock_quantity" = trunc("stock_quantity")
        AND ("compare_at_price" IS NULL OR ("compare_at_price" > "price" AND "compare_at_price" = trunc("compare_at_price")))
      );
    ALTER TABLE "pricing_tiers"
      ADD CONSTRAINT "pricing_tiers_minimum_check" CHECK ("minimum_quantity" >= 1 AND "minimum_quantity" = trunc("minimum_quantity")),
      ADD CONSTRAINT "pricing_tiers_range_check" CHECK ("maximum_quantity" IS NULL OR ("maximum_quantity" >= "minimum_quantity" AND "maximum_quantity" = trunc("maximum_quantity")));
    ALTER TABLE "pricing_tier_prices"
      ADD CONSTRAINT "pricing_tier_prices_unit_price_check" CHECK ("unit_price" >= 0 AND "unit_price" = trunc("unit_price"));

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
      IF TG_OP = 'UPDATE' AND NEW.product_id <> OLD.product_id THEN RAISE EXCEPTION 'cannot reparent a pricing tier with prices' USING ERRCODE = '23514'; END IF;
      PERFORM lock_pricing_product(NEW.product_id);
      IF NEW.active AND EXISTS (
        SELECT 1 FROM pricing_tiers tier WHERE tier.product_id = NEW.product_id AND tier.active
          AND tier.id <> COALESCE(NEW.id, 0)
          AND tier.minimum_quantity <= COALESCE(NEW.maximum_quantity, 9007199254740991)
          AND NEW.minimum_quantity <= COALESCE(tier.maximum_quantity, 9007199254740991)
      ) THEN RAISE EXCEPTION 'active pricing tier ranges overlap' USING ERRCODE = '23514'; END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER pricing_tiers_prevent_overlap BEFORE INSERT OR UPDATE ON pricing_tiers
      FOR EACH ROW EXECUTE FUNCTION enforce_pricing_tier_overlap();
    CREATE FUNCTION enforce_complete_pricing_tier()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.active AND (NEW.id IS NULL OR EXISTS (
        SELECT 1 FROM product_variants variant WHERE variant.product_id = NEW.product_id AND variant.active
          AND NOT EXISTS (SELECT 1 FROM pricing_tier_prices price WHERE price.pricing_tier_id = NEW.id AND price.variant_id = variant.id)
      )) THEN RAISE EXCEPTION 'active pricing tier is missing variant prices' USING ERRCODE = '23514'; END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER pricing_tiers_require_complete_prices BEFORE INSERT OR UPDATE ON pricing_tiers
      FOR EACH ROW EXECUTE FUNCTION enforce_complete_pricing_tier();
    CREATE FUNCTION enforce_active_variant_tier_prices()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP = 'UPDATE' AND NEW.product_id <> OLD.product_id THEN RAISE EXCEPTION 'cannot reparent a variant with tier prices' USING ERRCODE = '23514'; END IF;
      IF NEW.active THEN
        PERFORM lock_pricing_product(NEW.product_id);
        IF EXISTS (SELECT 1 FROM pricing_tiers tier WHERE tier.product_id = NEW.product_id AND tier.active
          AND (NEW.id IS NULL OR NOT EXISTS (SELECT 1 FROM pricing_tier_prices price WHERE price.pricing_tier_id = tier.id AND price.variant_id = NEW.id))
        ) THEN RAISE EXCEPTION 'active variant is missing tier prices' USING ERRCODE = '23514'; END IF;
      END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER product_variants_require_active_tier_prices BEFORE INSERT OR UPDATE ON product_variants
      FOR EACH ROW EXECUTE FUNCTION enforce_active_variant_tier_prices();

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
      IF TG_OP = 'UPDATE' AND NEW.discount_id <> OLD.discount_id THEN RAISE EXCEPTION 'discount target relationships are immutable' USING ERRCODE = '23514'; END IF;
      PERFORM lock_discount_scope(target_discount_id);
      SELECT scope, active INTO current_scope, current_active FROM discounts WHERE id = target_discount_id;
      IF TG_TABLE_NAME = 'discount_products' AND current_scope <> 'products' THEN RAISE EXCEPTION 'discount product target requires products scope' USING ERRCODE = '23514'; END IF;
      IF TG_TABLE_NAME = 'discount_categories' AND current_scope <> 'categories' THEN RAISE EXCEPTION 'discount category target requires categories scope' USING ERRCODE = '23514'; END IF;
      IF TG_OP = 'DELETE' AND current_active THEN
        IF TG_TABLE_NAME = 'discount_products' THEN SELECT count(*) INTO remaining_targets FROM discount_products WHERE discount_id = target_discount_id AND id <> OLD.id;
        ELSE SELECT count(*) INTO remaining_targets FROM discount_categories WHERE discount_id = target_discount_id AND id <> OLD.id; END IF;
        IF remaining_targets = 0 THEN RAISE EXCEPTION 'active scoped discount requires at least one target' USING ERRCODE = '23514'; END IF;
      END IF;
      RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    END;
    $$;
    CREATE TRIGGER discount_products_scope_target_check BEFORE INSERT OR UPDATE OR DELETE ON discount_products
      FOR EACH ROW EXECUTE FUNCTION enforce_discount_scope_target();
    CREATE TRIGGER discount_categories_scope_target_check BEFORE INSERT OR UPDATE OR DELETE ON discount_categories
      FOR EACH ROW EXECUTE FUNCTION enforce_discount_scope_target();
    CREATE FUNCTION enforce_discount_scope()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM pg_advisory_xact_lock(70202, NEW.id);
      IF NEW.scope = 'all' AND (EXISTS (SELECT 1 FROM discount_products WHERE discount_id = NEW.id) OR EXISTS (SELECT 1 FROM discount_categories WHERE discount_id = NEW.id)) THEN RAISE EXCEPTION 'all-scope discount cannot retain scoped targets' USING ERRCODE = '23514'; END IF;
      IF NEW.scope = 'products' AND EXISTS (SELECT 1 FROM discount_categories WHERE discount_id = NEW.id) THEN RAISE EXCEPTION 'products-scope discount cannot retain category targets' USING ERRCODE = '23514'; END IF;
      IF NEW.scope = 'categories' AND EXISTS (SELECT 1 FROM discount_products WHERE discount_id = NEW.id) THEN RAISE EXCEPTION 'categories-scope discount cannot retain product targets' USING ERRCODE = '23514'; END IF;
      IF NEW.active AND NEW.scope = 'products' AND NOT EXISTS (SELECT 1 FROM discount_products WHERE discount_id = NEW.id) THEN RAISE EXCEPTION 'active products discount requires a target' USING ERRCODE = '23514'; END IF;
      IF NEW.active AND NEW.scope = 'categories' AND NOT EXISTS (SELECT 1 FROM discount_categories WHERE discount_id = NEW.id) THEN RAISE EXCEPTION 'active categories discount requires a target' USING ERRCODE = '23514'; END IF;
      RETURN NEW;
    END;
    $$;
    CREATE CONSTRAINT TRIGGER discount_scope_target_check
      AFTER INSERT OR UPDATE OF scope, active ON discounts DEFERRABLE INITIALLY IMMEDIATE
      FOR EACH ROW EXECUTE FUNCTION enforce_discount_scope();
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "staff_sessions" CASCADE;
  DROP TABLE "staff" CASCADE;
  DROP TABLE "customers" CASCADE;
  DROP TABLE "service_accounts_scopes" CASCADE;
  DROP TABLE "service_accounts" CASCADE;
  DROP TABLE "auth_challenges" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "products" CASCADE;
  DROP TABLE "product_variants_options" CASCADE;
  DROP TABLE "product_variants" CASCADE;
  DROP TABLE "pricing_tiers" CASCADE;
  DROP TABLE "pricing_tier_prices" CASCADE;
  DROP TABLE "product_categories" CASCADE;
  DROP TABLE "product_media" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "product_tags" CASCADE;
  DROP TABLE "addresses" CASCADE;
  DROP TABLE "carts" CASCADE;
  DROP TABLE "cart_items" CASCADE;
  DROP TABLE "wishlist_items" CASCADE;
  DROP TABLE "shipping_methods" CASCADE;
  DROP TABLE "discounts" CASCADE;
  DROP TABLE "discount_products" CASCADE;
  DROP TABLE "discount_categories" CASCADE;
  DROP TABLE "discount_redemptions" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "order_items_product_snapshot_options" CASCADE;
  DROP TABLE "order_items" CASCADE;
  DROP TABLE "order_events" CASCADE;
  DROP TABLE "payments" CASCADE;
  DROP TABLE "payment_attempts" CASCADE;
  DROP TABLE "payment_verifications" CASCADE;
  DROP TABLE "payment_refunds" CASCADE;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "notifications" CASCADE;
  DROP TABLE "notification_deliveries" CASCADE;
  DROP TABLE "article_categories" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "_articles_v" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "faqs" CASCADE;
  DROP TABLE "outbox_events" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_jobs_log" CASCADE;
  DROP TABLE "payload_jobs" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "navigation_items" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "store_settings" CASCADE;
  DROP TABLE "payload_jobs_stats" CASCADE;
  DROP TYPE "public"."enum_staff_role";
  DROP TYPE "public"."enum_staff_status";
  DROP TYPE "public"."enum_customers_status";
  DROP TYPE "public"."enum_service_accounts_scopes";
  DROP TYPE "public"."enum_auth_challenges_purpose";
  DROP TYPE "public"."enum_products_status";
  DROP TYPE "public"."enum_carts_status";
  DROP TYPE "public"."enum_discounts_kind";
  DROP TYPE "public"."enum_discounts_scope";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_order_items_pricing_snapshot_source";
  DROP TYPE "public"."enum_order_events_type";
  DROP TYPE "public"."enum_order_events_actor_type";
  DROP TYPE "public"."enum_payments_status";
  DROP TYPE "public"."enum_payment_attempts_status";
  DROP TYPE "public"."enum_payment_verifications_outcome";
  DROP TYPE "public"."enum_payment_refunds_outcome";
  DROP TYPE "public"."enum_reviews_status";
  DROP TYPE "public"."enum_notifications_type";
  DROP TYPE "public"."enum_notification_deliveries_channel";
  DROP TYPE "public"."enum_notification_deliveries_status";
  DROP TYPE "public"."enum_articles_status";
  DROP TYPE "public"."enum__articles_v_version_status";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_outbox_events_status";
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  DROP TYPE "public"."enum_payload_jobs_log_state";
  DROP TYPE "public"."enum_payload_jobs_task_slug";`)
}
