import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The baseline: the whole schema in one migration, generated from the Payload config. It runs
// only on an empty database (reset it with scripts/reset-db.ts). Two parts are written by hand
// because the Payload config cannot express them; keep them when you regenerate this file
// (test/migration-baseline.test.ts checks them):
// - the partial `WHERE ... IS NOT NULL` on `order_purpose_idx` and `customOrder_purpose_idx`;
// - `commerce_order_number_seq` (starts at 1001) and `commerce_custom_order_number_seq`,
//   read with nextval() by checkout and by custom orders.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_customers_status" AS ENUM('active', 'locked', 'disabled');
  CREATE TYPE "public"."enum_auth_challenges_purpose" AS ENUM('login', 'reset-password', 'confirm-identity', 'change-phone');
  CREATE TYPE "public"."enum_products_status" AS ENUM('draft', 'published', 'retired');
  CREATE TYPE "public"."enum_carts_status" AS ENUM('active', 'converted', 'abandoned');
  CREATE TYPE "public"."enum_stock_alerts_status" AS ENUM('waiting', 'notified', 'cancelled');
  CREATE TYPE "public"."enum_orders_shipping_method_snapshot_provider" AS ENUM('post', 'tipax', 'courier', 'freight', 'pickup', 'other');
  CREATE TYPE "public"."enum_orders_shipping_method_snapshot_payment_mode" AS ENUM('prepaid', 'pay-on-delivery');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('pending-payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_order_items_pricing_snapshot_source" AS ENUM('base', 'sale', 'tier');
  CREATE TYPE "public"."enum_order_events_type" AS ENUM('placed', 'payment-attempted', 'payment-rejected', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'expired', 'refunded');
  CREATE TYPE "public"."enum_order_events_actor_type" AS ENUM('customer', 'staff', 'service', 'system');
  CREATE TYPE "public"."enum_payments_target_type" AS ENUM('order', 'custom-order');
  CREATE TYPE "public"."enum_payments_purpose" AS ENUM('full', 'deposit', 'balance');
  CREATE TYPE "public"."enum_payments_status" AS ENUM('pending', 'paid', 'failed', 'partially-refunded', 'refunded');
  CREATE TYPE "public"."enum_order_returns_reason" AS ENUM('defect', 'wrong-item', 'size', 'change-of-mind');
  CREATE TYPE "public"."enum_order_returns_status" AS ENUM('pending', 'approved', 'rejected', 'closed');
  CREATE TYPE "public"."enum_reviews_status" AS ENUM('pending', 'approved', 'rejected');
  CREATE TYPE "public"."enum_inquiries_status" AS ENUM('new', 'in-review', 'resolved', 'rejected');
  CREATE TYPE "public"."enum_inquiries_kind" AS ENUM('contact', 'supplier');
  CREATE TYPE "public"."enum_custom_orders_shipping_method_snapshot_provider" AS ENUM('post', 'tipax', 'courier', 'freight', 'pickup', 'other');
  CREATE TYPE "public"."enum_custom_orders_shipping_method_snapshot_payment_mode" AS ENUM('prepaid', 'pay-on-delivery');
  CREATE TYPE "public"."enum_custom_orders_status" AS ENUM('awaiting-deposit', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_custom_order_files_uploaded_by_type" AS ENUM('customer', 'staff');
  CREATE TYPE "public"."enum_custom_order_events_type" AS ENUM('placed', 'deposit-attempted', 'deposit-rejected', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'balance-attempted', 'balance-rejected', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired', 'file-replaced', 'adjustment-added', 'refunded');
  CREATE TYPE "public"."enum_custom_order_events_from_status" AS ENUM('awaiting-deposit', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_custom_order_events_to_status" AS ENUM('awaiting-deposit', 'deposit-paid', 'design-review', 'in-production', 'awaiting-balance', 'ready-to-ship', 'shipped', 'delivered', 'cancelled', 'expired');
  CREATE TYPE "public"."enum_custom_order_events_actor" AS ENUM('customer', 'staff', 'system');
  CREATE TYPE "public"."enum_outbox_events_status" AS ENUM('pending', 'processing', 'delivered', 'failed');
  CREATE TYPE "public"."enum_tags_group" AS ENUM('season', 'material', 'style', 'customization', 'audience', 'promo', 'other');
  CREATE TYPE "public"."enum_discounts_kind" AS ENUM('fixed', 'percentage');
  CREATE TYPE "public"."enum_discounts_scope" AS ENUM('all', 'products', 'categories');
  CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__articles_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_faqs_category" AS ENUM('general', 'shipping', 'orders', 'pricing');
  CREATE TYPE "public"."enum_order_refunds_cause" AS ENUM('order-cancelled', 'return', 'verification-incident', 'other');
  CREATE TYPE "public"."enum_order_refunds_status" AS ENUM('pending', 'paid', 'rejected');
  CREATE TYPE "public"."enum_order_refunds_outcome" AS ENUM('succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_settlements_kind" AS ENUM('paid', 'late', 'mismatch');
  CREATE TYPE "public"."enum_payment_invoices_items_unit_price_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_status" AS ENUM('open', 'awaiting-review', 'paid', 'partially-refunded', 'refunded', 'cancelled');
  CREATE TYPE "public"."enum_payment_invoices_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_paid_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_refunded_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_invoices_delivery_status" AS ENUM('not-required', 'pending', 'queued', 'delivered', 'failed');
  CREATE TYPE "public"."enum_payment_attempts_status" AS ENUM('created', 'redirected', 'verifying', 'paid', 'failed', 'cancelled', 'expired', 'awaiting-review', 'rejected');
  CREATE TYPE "public"."enum_payment_attempts_base_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_attempts_adjustment_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_attempts_payable_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_refunds_status" AS ENUM('recorded', 'queued', 'succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_refunds_kind" AS ENUM('manual', 'provider');
  CREATE TYPE "public"."enum_payment_refunds_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_refunds_base_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_shipping_methods_provinces" AS ENUM('tehran', 'alborz', 'isfahan', 'fars', 'khorasan-razavi', 'east-azerbaijan', 'west-azerbaijan', 'ardabil', 'gilan', 'mazandaran', 'golestan', 'qazvin', 'zanjan', 'qom', 'markazi', 'hamadan', 'kurdistan', 'kermanshah', 'ilam', 'lorestan', 'khuzestan', 'chaharmahal-bakhtiari', 'kohgiluyeh-boyer-ahmad', 'bushehr', 'hormozgan', 'kerman', 'yazd', 'semnan', 'south-khorasan', 'north-khorasan', 'sistan-baluchestan');
  CREATE TYPE "public"."enum_shipping_methods_provider" AS ENUM('post', 'tipax', 'courier', 'freight', 'pickup', 'other');
  CREATE TYPE "public"."enum_shipping_methods_payment_mode" AS ENUM('prepaid', 'pay-on-delivery');
  CREATE TYPE "public"."enum_shipping_methods_available_in" AS ENUM('storefront', 'custom-order', 'both');
  CREATE TYPE "public"."enum_sms_providers_type" AS ENUM('kavenegar', 'mock');
  CREATE TYPE "public"."enum_payment_methods_mode" AS ENUM('sandbox', 'live');
  CREATE TYPE "public"."enum_payment_methods_type" AS ENUM('zibal', 'mock');
  CREATE TYPE "public"."enum_payment_methods_min_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_methods_max_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_staff_role" AS ENUM('admin', 'employee');
  CREATE TYPE "public"."enum_staff_status" AS ENUM('active', 'disabled');
  CREATE TYPE "public"."enum_service_accounts_scopes" AS ENUM('catalog:read', 'commerce:write', 'content:read', 'health:diagnostics', 'payments:verify');
  CREATE TYPE "public"."enum_notifications_type" AS ENUM('order-placed', 'payment-confirmed', 'order-processing', 'order-shipped', 'order-delivered', 'order-cancelled', 'order-expired', 'payment-not-accepted', 'refund-issued', 'custom-order-deposit-paid', 'custom-order-balance-ready', 'custom-order-shipped', 'return-approved', 'return-rejected');
  CREATE TYPE "public"."enum_notifications_route_key" AS ENUM('order-detail', 'custom-order-detail');
  CREATE TYPE "public"."enum_sms_messages_status" AS ENUM('queued', 'claimed', 'sent', 'failed');
  CREATE TYPE "public"."enum_sms_messages_mode" AS ENUM('queued', 'immediate');
  CREATE TYPE "public"."enum_payment_verifications_outcome" AS ENUM('succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_verifications_verified_amount_unit" AS ENUM('IRR', 'IRT');
  CREATE TYPE "public"."enum_payment_tasks_status" AS ENUM('queued', 'claimed', 'succeeded', 'failed');
  CREATE TYPE "public"."enum_payment_tasks_kind" AS ENUM('deliver', 'cancel', 'update');
  CREATE TYPE "public"."enum_payment_events_name" AS ENUM('onInvoicePaid', 'onInvoicePaidLate', 'onInvoiceRefunded', 'onInvoicePartiallyRefunded', 'onInvoiceDelivered', 'onAttemptFailed', 'onCardToCardSubmitted', 'onCardToCardRejected', 'onCardToCardReviewOverdue', 'onTaskFailed');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'expirePendingOrders', 'expireCustomOrderDeposits', 'projectNotifications', 'smsHealth', 'syncSearchIndex', 'applySaleBoundaries', 'refreshSalesScores', 'sendStockAlerts', 'payment-redispatch-events', 'payment-card-review-overdue', 'schedulePublish');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'expirePendingOrders', 'expireCustomOrderDeposits', 'projectNotifications', 'smsHealth', 'syncSearchIndex', 'applySaleBoundaries', 'refreshSalesScores', 'sendStockAlerts', 'payment-redispatch-events', 'payment-card-review-overdue', 'schedulePublish');
  CREATE TYPE "public"."enum_home_page_sections_key" AS ENUM('about', 'brands', 'categories', 'products', 'custom-order', 'banner', 'portfolio', 'articles', 'faq');
  CREATE TYPE "public"."enum_home_page_sections_variant" AS ENUM('story', 'marquee', 'tiles', 'grid', 'band', 'panel', 'split', 'overlay', 'gallery', 'carousel', 'hub');
  CREATE TYPE "public"."enum_home_page_hero_variant" AS ENUM('full', 'compact');
  CREATE TYPE "public"."enum_home_page_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__home_page_v_version_sections_key" AS ENUM('about', 'brands', 'categories', 'products', 'custom-order', 'banner', 'portfolio', 'articles', 'faq');
  CREATE TYPE "public"."enum__home_page_v_version_sections_variant" AS ENUM('story', 'marquee', 'tiles', 'grid', 'band', 'panel', 'split', 'overlay', 'gallery', 'carousel', 'hub');
  CREATE TYPE "public"."enum__home_page_v_version_hero_variant" AS ENUM('full', 'compact');
  CREATE TYPE "public"."enum__home_page_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_contact_channels_channels_placements" AS ENUM('banner', 'fab', 'footer', 'contact-page');
  CREATE TYPE "public"."enum_contact_channels_channels_kind" AS ENUM('instagram', 'telegram', 'whatsapp', 'eitaa', 'bale', 'rubika', 'soroush', 'aparat', 'linkedin', 'youtube', 'x', 'phone', 'email');
  CREATE TYPE "public"."enum_commerce_policy_returns_accepted_reasons" AS ENUM('defect', 'wrong-item', 'size', 'change-of-mind');
  CREATE TYPE "public"."enum_commerce_policy_cancellation_customer_cancel_until" AS ENUM('pending-payment', 'paid');
  CREATE TYPE "public"."enum_commerce_policy_returns_window_starts_at" AS ENUM('delivered', 'shipped');
  CREATE TYPE "public"."enum_custom_order_settings_allowed_file_extensions" AS ENUM('png', 'jpeg', 'pdf', 'ai', 'svg', 'eps');
  CREATE TABLE "customers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_customers_status" DEFAULT 'active',
  	"phone_verified_at" timestamp(3) with time zone,
  	"first_name" varchar,
  	"last_name" varchar,
  	"phone" varchar NOT NULL,
  	"password_hash" varchar,
  	"password_failed_attempts" numeric DEFAULT 0,
  	"password_lock_until" timestamp(3) with time zone,
  	"password_changed_at" timestamp(3) with time zone,
  	"session_version" numeric DEFAULT 1 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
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
  
  CREATE TABLE "products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_products_status" DEFAULT 'draft',
  	"review_count" numeric DEFAULT 0 NOT NULL,
  	"title" varchar NOT NULL,
  	"brand_id" integer,
  	"description" jsonb,
  	"slug" varchar NOT NULL,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"rating_sum" numeric DEFAULT 0 NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"search_key" varchar,
  	"sales_score" numeric DEFAULT 0 NOT NULL,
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
  	"customer_id" integer,
  	"status" "enum_carts_status" DEFAULT 'active',
  	"anonymous_session_id" varchar,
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
  
  CREATE TABLE "stock_alerts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"variant_id" integer NOT NULL,
  	"status" "enum_stock_alerts_status" DEFAULT 'waiting' NOT NULL,
  	"requested_at" timestamp(3) with time zone NOT NULL,
  	"notified_at" timestamp(3) with time zone,
  	"next_attempt_at" timestamp(3) with time zone,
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
  	"cancellation_reason" varchar,
  	"cancelled_at" timestamp(3) with time zone,
  	"subtotal" numeric NOT NULL,
  	"discount_amount" numeric NOT NULL,
  	"shipping_amount" numeric NOT NULL,
  	"tax_amount" numeric DEFAULT 0 NOT NULL,
  	"final_amount" numeric NOT NULL,
  	"shipping_address_snapshot_recipient_first_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_last_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_phone" varchar NOT NULL,
  	"shipping_address_snapshot_postal_code" varchar NOT NULL,
  	"shipping_address_snapshot_province" varchar NOT NULL,
  	"shipping_address_snapshot_city" varchar NOT NULL,
  	"shipping_address_snapshot_address_line" varchar NOT NULL,
  	"shipping_address_snapshot_plaque" varchar NOT NULL,
  	"shipping_address_snapshot_unit" varchar,
  	"shipping_method_snapshot_title" varchar NOT NULL,
  	"shipping_method_snapshot_price" numeric NOT NULL,
  	"shipping_method_snapshot_provider" "enum_orders_shipping_method_snapshot_provider",
  	"shipping_method_snapshot_payment_mode" "enum_orders_shipping_method_snapshot_payment_mode",
  	"shipping_method_snapshot_delivery_estimate" varchar NOT NULL,
  	"shipping_method_snapshot_code" varchar NOT NULL,
  	"shipping_method_snapshot_free_above" numeric,
  	"shipping_method_snapshot_tracking_url_template" varchar,
  	"tracking_code" varchar,
  	"shipped_at" timestamp(3) with time zone,
  	"delivered_at" timestamp(3) with time zone,
  	"customer_id" integer NOT NULL,
  	"customer_snapshot_first_name" varchar NOT NULL,
  	"customer_snapshot_last_name" varchar NOT NULL,
  	"customer_snapshot_phone" varchar NOT NULL,
  	"payment_deadline" timestamp(3) with time zone NOT NULL,
  	"number" varchar NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"source_cart_id" integer,
  	"stock_released_at" timestamp(3) with time zone,
  	"tax_snapshot_rate_basis_points" numeric,
  	"tax_snapshot_prices_include_tax" boolean DEFAULT false,
  	"discount_snapshot" jsonb,
  	"status" "enum_orders_status" DEFAULT 'pending-payment',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"product_id" integer,
  	"variant_id" integer,
  	"quantity" numeric NOT NULL,
  	"unit_price" numeric NOT NULL,
  	"line_total" numeric NOT NULL,
  	"pricing_snapshot_source" "enum_order_items_pricing_snapshot_source" NOT NULL,
  	"pricing_snapshot_base_unit_price" numeric NOT NULL,
  	"pricing_snapshot_effective_unit_price" numeric NOT NULL,
  	"pricing_snapshot_minimum_quantity" numeric,
  	"pricing_snapshot_discount_basis_points" numeric,
  	"product_snapshot_sku" varchar NOT NULL,
  	"product_snapshot_title" varchar NOT NULL,
  	"product_snapshot_variant_title" varchar NOT NULL,
  	"product_snapshot_product_id" varchar NOT NULL,
  	"product_snapshot_variant_id" varchar NOT NULL,
  	"product_snapshot_slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"type" "enum_order_events_type",
  	"actor_type" "enum_order_events_actor_type",
  	"actor_name" varchar NOT NULL,
  	"actor_id" varchar,
  	"metadata" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"target_type" "enum_payments_target_type" DEFAULT 'order' NOT NULL,
  	"purpose" "enum_payments_purpose" DEFAULT 'full' NOT NULL,
  	"order_id" integer,
  	"custom_order_id" integer,
  	"invoice_id" integer,
  	"amount" numeric NOT NULL,
  	"paid_amount" numeric NOT NULL,
  	"refunded_amount" numeric NOT NULL,
  	"status" "enum_payments_status" DEFAULT 'pending',
  	"paid_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_returns" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"customer_id" integer NOT NULL,
  	"order_item_id" integer NOT NULL,
  	"quantity" numeric NOT NULL,
  	"reason" "enum_order_returns_reason" NOT NULL,
  	"description" varchar NOT NULL,
  	"status" "enum_order_returns_status" DEFAULT 'pending' NOT NULL,
  	"staff_reply" varchar,
  	"decided_at" timestamp(3) with time zone,
  	"decided_by_id" integer,
  	"outcome" varchar,
  	"closed_at" timestamp(3) with time zone,
  	"closed_by_id" integer,
  	"refund_id" integer,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "return_photos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_return_id" integer NOT NULL,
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
  	"focal_y" numeric
  );
  
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"rating" numeric NOT NULL,
  	"title" varchar,
  	"body" varchar NOT NULL,
  	"status" "enum_reviews_status" DEFAULT 'pending',
  	"moderated_by_id" integer,
  	"moderated_at" timestamp(3) with time zone,
  	"customer_id" integer NOT NULL,
  	"product_id" integer NOT NULL,
  	"order_item_id" integer,
  	"verified_purchase" boolean DEFAULT true,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "inquiries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"subject" varchar,
  	"message" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"full_name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"email" varchar,
  	"status" "enum_inquiries_status" DEFAULT 'new' NOT NULL,
  	"kind" "enum_inquiries_kind" NOT NULL,
  	"business_name" varchar,
  	"city" varchar,
  	"product_categories" varchar,
  	"monthly_capacity" varchar,
  	"website" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "custom_orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cancellation_reason" varchar,
  	"cancelled_at" timestamp(3) with time zone,
  	"total_quantity" numeric NOT NULL,
  	"goods_total" numeric NOT NULL,
  	"tax_added_to_total" numeric DEFAULT 0 NOT NULL,
  	"order_total" numeric NOT NULL,
  	"shipping_amount" numeric DEFAULT 0 NOT NULL,
  	"adjustment_total" numeric DEFAULT 0 NOT NULL,
  	"notes" varchar,
  	"shipping_address_snapshot_recipient_first_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_last_name" varchar NOT NULL,
  	"shipping_address_snapshot_recipient_phone" varchar NOT NULL,
  	"shipping_address_snapshot_postal_code" varchar NOT NULL,
  	"shipping_address_snapshot_province" varchar NOT NULL,
  	"shipping_address_snapshot_city" varchar NOT NULL,
  	"shipping_address_snapshot_address_line" varchar NOT NULL,
  	"shipping_address_snapshot_plaque" varchar NOT NULL,
  	"shipping_address_snapshot_unit" varchar,
  	"shipping_method_snapshot_title" varchar NOT NULL,
  	"shipping_method_snapshot_price" numeric NOT NULL,
  	"shipping_method_snapshot_provider" "enum_custom_orders_shipping_method_snapshot_provider",
  	"shipping_method_snapshot_payment_mode" "enum_custom_orders_shipping_method_snapshot_payment_mode",
  	"shipping_method_snapshot_delivery_estimate" varchar NOT NULL,
  	"shipping_method_snapshot_code" varchar NOT NULL,
  	"shipping_method_snapshot_free_above" numeric,
  	"shipping_method_snapshot_tracking_url_template" varchar,
  	"tracking_code" varchar,
  	"shipped_at" timestamp(3) with time zone,
  	"delivered_at" timestamp(3) with time zone,
  	"customer_id" integer NOT NULL,
  	"customer_snapshot_first_name" varchar NOT NULL,
  	"customer_snapshot_last_name" varchar NOT NULL,
  	"customer_snapshot_phone" varchar NOT NULL,
  	"deposit_amount" numeric NOT NULL,
  	"deposit_deadline" timestamp(3) with time zone NOT NULL,
  	"number" varchar NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"deposit_rate_basis_points" numeric NOT NULL,
  	"tax_amount" numeric DEFAULT 0 NOT NULL,
  	"tax_snapshot_rate_basis_points" numeric,
  	"tax_snapshot_prices_include_tax" boolean DEFAULT false,
  	"configuration_snapshot" jsonb NOT NULL,
  	"status" "enum_custom_orders_status" DEFAULT 'awaiting-deposit',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "custom_order_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"custom_order_id" integer NOT NULL,
  	"placement_code" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"uploaded_by_type" "enum_custom_order_files_uploaded_by_type" NOT NULL,
  	"uploaded_by_name" varchar NOT NULL,
  	"uploaded_by_actor_id" varchar NOT NULL,
  	"replacement_reason" varchar,
  	"replaced_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric
  );
  
  CREATE TABLE "custom_order_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"custom_order_id" integer NOT NULL,
  	"type" "enum_custom_order_events_type" NOT NULL,
  	"from_status" "enum_custom_order_events_from_status",
  	"to_status" "enum_custom_order_events_to_status",
  	"actor" "enum_custom_order_events_actor" NOT NULL,
  	"actor_name" varchar NOT NULL,
  	"note" varchar,
  	"actor_id" varchar,
  	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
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
  
  CREATE TABLE "sms_dispatch_keys" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"message_id" integer,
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
  	"sizes_thumbnail_url" varchar,
  	"sizes_thumbnail_width" numeric,
  	"sizes_thumbnail_height" numeric,
  	"sizes_thumbnail_mime_type" varchar,
  	"sizes_thumbnail_filesize" numeric,
  	"sizes_thumbnail_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_large_url" varchar,
  	"sizes_large_width" numeric,
  	"sizes_large_height" numeric,
  	"sizes_large_mime_type" varchar,
  	"sizes_large_filesize" numeric,
  	"sizes_large_filename" varchar
  );
  
  CREATE TABLE "categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"show_on_home" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"parent_id" integer,
  	"image_id" integer,
  	"description" varchar,
  	"slug" varchar NOT NULL,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "brands" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"logo_id" integer,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "product_variants_pricing_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"minimum_quantity" numeric NOT NULL,
  	"discount_basis_points" numeric NOT NULL
  );
  
  CREATE TABLE "product_variants" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"product_id" integer NOT NULL,
  	"title" varchar NOT NULL,
  	"sku" varchar NOT NULL,
  	"price" numeric NOT NULL,
  	"stock_quantity" numeric DEFAULT 0,
  	"sale_price" numeric,
  	"sale_from" timestamp(3) with time zone,
  	"sale_until" timestamp(3) with time zone,
  	"sale_live" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"group" "enum_tags_group" DEFAULT 'other' NOT NULL,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "discounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT false,
  	"code" varchar NOT NULL,
  	"kind" "enum_discounts_kind",
  	"fixed_amount" numeric,
  	"basis_points" numeric,
  	"max_discount" numeric,
  	"min_subtotal" numeric NOT NULL,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"usage_limit" numeric,
  	"per_customer_limit" numeric,
  	"scope" "enum_discounts_scope" DEFAULT 'all' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "hat_models_placements" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"title" varchar NOT NULL
  );
  
  CREATE TABLE "hat_models" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"image_id" integer NOT NULL,
  	"description" varchar,
  	"slug" varchar NOT NULL,
  	"consumption_cm" numeric NOT NULL,
  	"labor_price" numeric NOT NULL,
  	"minimum_order_quantity" numeric NOT NULL,
  	"slug_lock" boolean DEFAULT true,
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
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"bolt_length_cm" numeric NOT NULL,
  	"bolt_price" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "hat_sizes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "decoration_methods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"unit_price" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "article_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"title" varchar NOT NULL,
  	"description" varchar,
  	"slug" varchar NOT NULL,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"category_id" integer,
  	"author_id" integer,
  	"published_at" timestamp(3) with time zone,
  	"published_by_id" integer,
  	"title" varchar,
  	"excerpt" varchar,
  	"featured_image_id" integer,
  	"content" jsonb,
  	"slug" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_articles_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_category_id" integer,
  	"version_author_id" integer,
  	"version_published_at" timestamp(3) with time zone,
  	"version_published_by_id" integer,
  	"version_title" varchar,
  	"version_excerpt" varchar,
  	"version_featured_image_id" integer,
  	"version_content" jsonb,
  	"version_slug" varchar,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_slug_lock" boolean DEFAULT true,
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
  	"content" jsonb,
  	"slug" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"published_at" timestamp(3) with time zone,
  	"slug_lock" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_content" jsonb,
  	"version_slug" varchar,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_published_at" timestamp(3) with time zone,
  	"version_slug_lock" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "faqs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"published" boolean DEFAULT false,
  	"sort_order" numeric DEFAULT 0,
  	"question" varchar NOT NULL,
  	"answer" jsonb,
  	"category" "enum_faqs_category" DEFAULT 'general' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_refunds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"payment_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"cause" "enum_order_refunds_cause" DEFAULT 'other',
  	"reason" varchar NOT NULL,
  	"destination_sheba" varchar,
  	"destination_card_number" varchar,
  	"destination_holder_name" varchar,
  	"provider_reference" varchar,
  	"rejection_note" varchar,
  	"status" "enum_order_refunds_status" DEFAULT 'pending',
  	"transferred_at" timestamp(3) with time zone,
  	"requested_by_id" integer,
  	"outcome" "enum_order_refunds_outcome",
  	"restock" boolean DEFAULT false,
  	"recorded_by_id" integer,
  	"recorded_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_settlements" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"attempt" varchar NOT NULL,
  	"invoice_id" integer NOT NULL,
  	"payment_id" integer NOT NULL,
  	"kind" "enum_payment_settlements_kind" NOT NULL,
  	"amount" numeric NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "custom_order_adjustments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"custom_order_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"reason" varchar NOT NULL,
  	"actor_name" varchar NOT NULL,
  	"actor_id" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_invoices_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item_id" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"quantity" numeric NOT NULL,
  	"unit_price_amount" numeric NOT NULL,
  	"unit_price_unit" "enum_payment_invoices_items_unit_price_unit" NOT NULL
  );
  
  CREATE TABLE "payment_invoices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_payment_invoices_status" DEFAULT 'open' NOT NULL,
  	"paid_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"ref_type" varchar NOT NULL,
  	"ref_ref_id" varchar NOT NULL,
  	"owner_id" integer NOT NULL,
  	"amount_amount" numeric NOT NULL,
  	"amount_unit" "enum_payment_invoices_amount_unit" NOT NULL,
  	"paid_amount_amount" numeric,
  	"paid_amount_unit" "enum_payment_invoices_paid_amount_unit",
  	"refunded_amount_amount" numeric,
  	"refunded_amount_unit" "enum_payment_invoices_refunded_amount_unit",
  	"paid_attempt_id" integer,
  	"delivery_status" "enum_payment_invoices_delivery_status" DEFAULT 'not-required' NOT NULL,
  	"delivery_delivered_at" timestamp(3) with time zone,
  	"delivery_invoice_number" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_attempts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_payment_attempts_status" DEFAULT 'created' NOT NULL,
  	"submitted_at" timestamp(3) with time zone,
  	"reviewed_by_id" integer,
  	"reviewed_at" timestamp(3) with time zone,
  	"invoice_id" integer NOT NULL,
  	"method_id" integer,
  	"method_snapshot_type" varchar NOT NULL,
  	"method_snapshot_title" varchar NOT NULL,
  	"method_snapshot_adjustment_percent" numeric NOT NULL,
  	"base_amount_amount" numeric NOT NULL,
  	"base_amount_unit" "enum_payment_attempts_base_amount_unit" NOT NULL,
  	"adjustment_amount_amount" numeric NOT NULL,
  	"adjustment_amount_unit" "enum_payment_attempts_adjustment_amount_unit" NOT NULL,
  	"payable_amount_amount" numeric NOT NULL,
  	"payable_amount_unit" "enum_payment_attempts_payable_amount_unit" NOT NULL,
  	"destination_card_number" varchar,
  	"destination_card_holder_name" varchar,
  	"destination_card_bank_name" varchar,
  	"tracking_code" varchar,
  	"payer_card_last4" varchar,
  	"paid_at_claimed" timestamp(3) with time zone,
  	"reject_reason" varchar,
  	"failure_code" varchar,
  	"idempotency_key" varchar NOT NULL,
  	"idempotency_scope" varchar NOT NULL,
  	"authority" varchar,
  	"redirect" jsonb,
  	"provider_ref" jsonb,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"overdue_notified_at" timestamp(3) with time zone,
  	"authority_key" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_refunds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_payment_refunds_status" DEFAULT 'recorded' NOT NULL,
  	"kind" "enum_payment_refunds_kind" NOT NULL,
  	"recorded_by_id" integer,
  	"invoice_id" integer NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"amount_amount" numeric NOT NULL,
  	"amount_unit" "enum_payment_refunds_amount_unit" NOT NULL,
  	"base_amount_amount" numeric NOT NULL,
  	"base_amount_unit" "enum_payment_refunds_base_amount_unit" NOT NULL,
  	"reason" varchar,
  	"items" jsonb,
  	"provider_data" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "shipping_methods_provinces" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_shipping_methods_provinces",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "shipping_methods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"provider" "enum_shipping_methods_provider" DEFAULT 'other' NOT NULL,
  	"description" varchar,
  	"delivery_estimate" varchar NOT NULL,
  	"price" numeric NOT NULL,
  	"free_above" numeric,
  	"payment_mode" "enum_shipping_methods_payment_mode" DEFAULT 'prepaid' NOT NULL,
  	"available_in" "enum_shipping_methods_available_in" DEFAULT 'storefront' NOT NULL,
  	"minimum_order_amount" numeric,
  	"maximum_order_amount" numeric,
  	"minimum_item_count" numeric,
  	"tracking_url_template" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sms_providers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"is_active" boolean DEFAULT false,
  	"title" varchar NOT NULL,
  	"type" "enum_sms_providers_type" NOT NULL,
  	"sender" varchar,
  	"has_credentials" boolean DEFAULT false,
  	"sealed_credentials" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_methods_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar,
  	"holder_name" varchar,
  	"bank_name" varchar,
  	"is_enabled" boolean DEFAULT true
  );
  
  CREATE TABLE "payment_methods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"is_enabled" boolean DEFAULT false,
  	"mode" "enum_payment_methods_mode" DEFAULT 'sandbox' NOT NULL,
  	"sort_order" numeric DEFAULT 0,
  	"title" varchar NOT NULL,
  	"type" "enum_payment_methods_type" NOT NULL,
  	"logo" varchar,
  	"adjustment_percent" numeric DEFAULT 0 NOT NULL,
  	"min_amount_amount" numeric,
  	"min_amount_unit" "enum_payment_methods_min_amount_unit",
  	"max_amount_amount" numeric,
  	"max_amount_unit" "enum_payment_methods_max_amount_unit",
  	"has_credentials" boolean DEFAULT false,
  	"review_deadline_hours" numeric,
  	"sealed_credentials" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "staff_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "staff" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"role" "enum_staff_role" DEFAULT 'employee',
  	"status" "enum_staff_status" DEFAULT 'active',
  	"first_name" varchar NOT NULL,
  	"last_name" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar,
  	"username" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "service_accounts_scopes" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_service_accounts_scopes",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "service_accounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"active" boolean DEFAULT true,
  	"name" varchar NOT NULL,
  	"identifier" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar
  );
  
  CREATE TABLE "notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_notifications_type" NOT NULL,
  	"read_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"customer_id" integer NOT NULL,
  	"order_id" integer,
  	"custom_order_id" integer,
  	"action_url" varchar,
  	"route_key" "enum_notifications_route_key",
  	"event_key" varchar NOT NULL,
  	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "sms_messages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_sms_messages_status" DEFAULT 'queued' NOT NULL,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"sent_at" timestamp(3) with time zone,
  	"receptor" varchar NOT NULL,
  	"template" varchar NOT NULL,
  	"last_error" varchar,
  	"provider_id" integer,
  	"provider_type" varchar,
  	"tokens" jsonb,
  	"sensitive" boolean DEFAULT false,
  	"mode" "enum_sms_messages_mode" DEFAULT 'queued' NOT NULL,
  	"held_tries" numeric DEFAULT 0 NOT NULL,
  	"claims" numeric DEFAULT 0 NOT NULL,
  	"next_attempt_at" timestamp(3) with time zone,
  	"claimed_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"provider_message_id" varchar,
  	"provider_data" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_verifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"outcome" "enum_payment_verifications_outcome" NOT NULL,
  	"received_at" timestamp(3) with time zone NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"provider" varchar NOT NULL,
  	"verified_amount_amount" numeric,
  	"verified_amount_unit" "enum_payment_verifications_verified_amount_unit",
  	"ref_number" varchar,
  	"card_masked" varchar,
  	"authority" varchar,
  	"provider_data" jsonb,
  	"success_key" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_tasks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_payment_tasks_status" DEFAULT 'queued' NOT NULL,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"run_after" timestamp(3) with time zone,
  	"claimed_at" timestamp(3) with time zone,
  	"kind" "enum_payment_tasks_kind" NOT NULL,
  	"attempt_id" integer NOT NULL,
  	"last_error" varchar,
  	"payload" jsonb,
  	"result" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payment_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"dispatched_at" timestamp(3) with time zone,
  	"tries" numeric DEFAULT 0 NOT NULL,
  	"name" "enum_payment_events_name" NOT NULL,
  	"invoice_id" integer,
  	"last_error" varchar,
  	"payload" jsonb,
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
  	"customers_id" integer,
  	"auth_challenges_id" integer,
  	"products_id" integer,
  	"product_categories_id" integer,
  	"product_media_id" integer,
  	"product_tags_id" integer,
  	"addresses_id" integer,
  	"carts_id" integer,
  	"cart_items_id" integer,
  	"wishlist_items_id" integer,
  	"stock_alerts_id" integer,
  	"discount_products_id" integer,
  	"discount_categories_id" integer,
  	"discount_redemptions_id" integer,
  	"orders_id" integer,
  	"order_items_id" integer,
  	"order_events_id" integer,
  	"payments_id" integer,
  	"order_returns_id" integer,
  	"return_photos_id" integer,
  	"reviews_id" integer,
  	"inquiries_id" integer,
  	"custom_orders_id" integer,
  	"custom_order_files_id" integer,
  	"custom_order_events_id" integer,
  	"outbox_events_id" integer,
  	"sms_dispatch_keys_id" integer,
  	"media_id" integer,
  	"categories_id" integer,
  	"brands_id" integer,
  	"product_variants_id" integer,
  	"tags_id" integer,
  	"discounts_id" integer,
  	"hat_models_id" integer,
  	"fabrics_id" integer,
  	"hat_sizes_id" integer,
  	"decoration_methods_id" integer,
  	"article_categories_id" integer,
  	"articles_id" integer,
  	"pages_id" integer,
  	"faqs_id" integer,
  	"order_refunds_id" integer,
  	"payment_settlements_id" integer,
  	"custom_order_adjustments_id" integer,
  	"payment_invoices_id" integer,
  	"payment_attempts_id" integer,
  	"payment_refunds_id" integer,
  	"shipping_methods_id" integer,
  	"sms_providers_id" integer,
  	"payment_methods_id" integer,
  	"staff_id" integer,
  	"service_accounts_id" integer,
  	"notifications_id" integer,
  	"sms_messages_id" integer,
  	"payment_verifications_id" integer,
  	"payment_tasks_id" integer,
  	"payment_events_id" integer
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
  
  CREATE TABLE "home_page_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"key" "enum_home_page_sections_key",
  	"variant" "enum_home_page_sections_variant",
  	"visible" boolean DEFAULT true
  );
  
  CREATE TABLE "home_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_variant" "enum_home_page_hero_variant" DEFAULT 'full',
  	"banner_image_id" integer,
  	"_status" "enum_home_page_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_home_page_v_version_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" "enum__home_page_v_version_sections_key",
  	"variant" "enum__home_page_v_version_sections_variant",
  	"visible" boolean DEFAULT true,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_hero_variant" "enum__home_page_v_version_hero_variant" DEFAULT 'full',
  	"version_banner_image_id" integer,
  	"version__status" "enum__home_page_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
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
  
  CREATE TABLE "contact_channels_channels_placements" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_contact_channels_channels_placements",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "contact_channels_channels" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_contact_channels_channels_kind" NOT NULL,
  	"handle" varchar NOT NULL
  );
  
  CREATE TABLE "contact_channels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"banner_text" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "store_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"store_name" varchar NOT NULL,
  	"order_number_prefix" varchar DEFAULT 'NX' NOT NULL,
  	"payment_timeout_minutes" numeric DEFAULT 15,
  	"tax_enabled" boolean DEFAULT false,
  	"tax_rate_basis_points" numeric DEFAULT 1000,
  	"tax_prices_include_tax" boolean DEFAULT true,
  	"product_page_purchase_notes" varchar,
  	"product_page_care_guide" varchar,
  	"trust_enamad_id" varchar,
  	"trust_enamad_code" varchar,
  	"trust_samandehi_id" varchar,
  	"trust_samandehi_code" varchar,
  	"default_seo_title" varchar,
  	"default_seo_description" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "commerce_policy_returns_accepted_reasons" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_commerce_policy_returns_accepted_reasons",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "commerce_policy" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"cancellation_customer_cancel_until" "enum_commerce_policy_cancellation_customer_cancel_until" DEFAULT 'paid',
  	"cancellation_reason_required" boolean DEFAULT true,
  	"returns_enabled" boolean DEFAULT true,
  	"returns_window_days" numeric DEFAULT 7,
  	"returns_window_starts_at" "enum_commerce_policy_returns_window_starts_at" DEFAULT 'delivered',
  	"returns_condition_text" varchar DEFAULT 'کالا باید استفاده‌نشده و در بسته‌بندی اولیه باشد.',
  	"shipping_free_shipping_threshold" numeric,
  	"reviews_buyers_only" boolean DEFAULT true,
  	"reviews_approval_required" boolean DEFAULT true,
  	"reviews_store_reviews_enabled" boolean DEFAULT false,
  	"cart_max_quantity_per_line" numeric DEFAULT 1000,
  	"cart_cart_lifetime_days" numeric DEFAULT 30,
  	"inventory_low_stock_threshold" numeric DEFAULT 5,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "commerce_policy_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "sms_settings_admin_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"phone" varchar NOT NULL
  );
  
  CREATE TABLE "sms_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT false,
  	"credit_value" numeric,
  	"credit_read_at" timestamp(3) with time zone,
  	"daily_limit_per_phone" numeric DEFAULT 10,
  	"events_order_placed_enabled" boolean DEFAULT false,
  	"events_payment_confirmed_enabled" boolean DEFAULT false,
  	"events_order_processing_enabled" boolean DEFAULT false,
  	"events_order_shipped_enabled" boolean DEFAULT false,
  	"events_order_delivered_enabled" boolean DEFAULT false,
  	"events_order_cancelled_enabled" boolean DEFAULT false,
  	"events_order_expired_enabled" boolean DEFAULT false,
  	"events_payment_not_accepted_enabled" boolean DEFAULT false,
  	"events_refund_issued_enabled" boolean DEFAULT false,
  	"events_custom_order_deposit_paid_enabled" boolean DEFAULT false,
  	"events_custom_order_balance_ready_enabled" boolean DEFAULT false,
  	"events_custom_order_shipped_enabled" boolean DEFAULT false,
  	"events_return_approved_enabled" boolean DEFAULT false,
  	"events_return_rejected_enabled" boolean DEFAULT false,
  	"events_back_in_stock_enabled" boolean DEFAULT false,
  	"events_admin_new_order_enabled" boolean DEFAULT false,
  	"events_admin_order_cancelled_enabled" boolean DEFAULT false,
  	"events_admin_refund_required_enabled" boolean DEFAULT false,
  	"events_admin_new_return_enabled" boolean DEFAULT false,
  	"events_admin_sms_failing_enabled" boolean DEFAULT false,
  	"events_admin_new_inquiry_enabled" boolean DEFAULT false,
  	"events_admin_low_stock_enabled" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "legal_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"terms_title" varchar NOT NULL,
  	"terms_updated_on" timestamp(3) with time zone,
  	"terms_content" jsonb,
  	"terms_seo_title" varchar,
  	"terms_seo_description" varchar,
  	"privacy_title" varchar NOT NULL,
  	"privacy_updated_on" timestamp(3) with time zone,
  	"privacy_content" jsonb,
  	"privacy_seo_title" varchar,
  	"privacy_seo_description" varchar,
  	"returns_title" varchar NOT NULL,
  	"returns_updated_on" timestamp(3) with time zone,
  	"returns_content" jsonb,
  	"returns_seo_title" varchar,
  	"returns_seo_description" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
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
  
  CREATE TABLE "payload_jobs_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"stats" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "auth_challenges" ADD CONSTRAINT "auth_challenges_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;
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
  ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_products" ADD CONSTRAINT "discount_products_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_products" ADD CONSTRAINT "discount_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_categories" ADD CONSTRAINT "discount_categories_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_categories" ADD CONSTRAINT "discount_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_redemptions" ADD CONSTRAINT "discount_redemptions_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_redemptions" ADD CONSTRAINT "discount_redemptions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "discount_redemptions" ADD CONSTRAINT "discount_redemptions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_source_cart_id_carts_id_fk" FOREIGN KEY ("source_cart_id") REFERENCES "public"."carts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_events" ADD CONSTRAINT "order_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_decided_by_id_staff_id_fk" FOREIGN KEY ("decided_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_closed_by_id_staff_id_fk" FOREIGN KEY ("closed_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_returns" ADD CONSTRAINT "order_returns_refund_id_order_refunds_id_fk" FOREIGN KEY ("refund_id") REFERENCES "public"."order_refunds"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "return_photos" ADD CONSTRAINT "return_photos_order_return_id_order_returns_id_fk" FOREIGN KEY ("order_return_id") REFERENCES "public"."order_returns"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_moderated_by_id_staff_id_fk" FOREIGN KEY ("moderated_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_orders" ADD CONSTRAINT "custom_orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_order_files" ADD CONSTRAINT "custom_order_files_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_order_events" ADD CONSTRAINT "custom_order_events_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sms_dispatch_keys" ADD CONSTRAINT "sms_dispatch_keys_message_id_sms_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."sms_messages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "brands" ADD CONSTRAINT "brands_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "product_variants_pricing_tiers" ADD CONSTRAINT "product_variants_pricing_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hat_models_placements" ADD CONSTRAINT "hat_models_placements_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."hat_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models" ADD CONSTRAINT "hat_models_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."hat_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_fabrics_fk" FOREIGN KEY ("fabrics_id") REFERENCES "public"."fabrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_hat_sizes_fk" FOREIGN KEY ("hat_sizes_id") REFERENCES "public"."hat_sizes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "hat_models_rels" ADD CONSTRAINT "hat_models_rels_decoration_methods_fk" FOREIGN KEY ("decoration_methods_id") REFERENCES "public"."decoration_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "fabrics_colors" ADD CONSTRAINT "fabrics_colors_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."fabrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_category_id_article_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."article_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_author_id_staff_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_published_by_id_staff_id_fk" FOREIGN KEY ("published_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "articles" ADD CONSTRAINT "articles_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_category_id_article_categories_id_fk" FOREIGN KEY ("version_category_id") REFERENCES "public"."article_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_author_id_staff_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_published_by_id_staff_id_fk" FOREIGN KEY ("version_published_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_requested_by_id_staff_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_refunds" ADD CONSTRAINT "order_refunds_recorded_by_id_staff_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_settlements" ADD CONSTRAINT "payment_settlements_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_settlements" ADD CONSTRAINT "payment_settlements_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "custom_order_adjustments" ADD CONSTRAINT "custom_order_adjustments_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_invoices_items" ADD CONSTRAINT "payment_invoices_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payment_invoices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_invoices" ADD CONSTRAINT "payment_invoices_owner_id_customers_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_invoices" ADD CONSTRAINT "payment_invoices_paid_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("paid_attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_reviewed_by_id_staff_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_method_id_payment_methods_id_fk" FOREIGN KEY ("method_id") REFERENCES "public"."payment_methods"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_recorded_by_id_staff_id_fk" FOREIGN KEY ("recorded_by_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_refunds" ADD CONSTRAINT "payment_refunds_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "shipping_methods_provinces" ADD CONSTRAINT "shipping_methods_provinces_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payment_methods_cards" ADD CONSTRAINT "payment_methods_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payment_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_sessions" ADD CONSTRAINT "staff_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "service_accounts_scopes" ADD CONSTRAINT "service_accounts_scopes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_custom_order_id_custom_orders_id_fk" FOREIGN KEY ("custom_order_id") REFERENCES "public"."custom_orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "sms_messages" ADD CONSTRAINT "sms_messages_provider_id_sms_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."sms_providers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_verifications" ADD CONSTRAINT "payment_verifications_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_tasks" ADD CONSTRAINT "payment_tasks_attempt_id_payment_attempts_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."payment_attempts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_invoice_id_payment_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "public"."payment_invoices"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customers_fk" FOREIGN KEY ("customers_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_auth_challenges_fk" FOREIGN KEY ("auth_challenges_id") REFERENCES "public"."auth_challenges"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_categories_fk" FOREIGN KEY ("product_categories_id") REFERENCES "public"."product_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_media_fk" FOREIGN KEY ("product_media_id") REFERENCES "public"."product_media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_tags_fk" FOREIGN KEY ("product_tags_id") REFERENCES "public"."product_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_addresses_fk" FOREIGN KEY ("addresses_id") REFERENCES "public"."addresses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_carts_fk" FOREIGN KEY ("carts_id") REFERENCES "public"."carts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cart_items_fk" FOREIGN KEY ("cart_items_id") REFERENCES "public"."cart_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wishlist_items_fk" FOREIGN KEY ("wishlist_items_id") REFERENCES "public"."wishlist_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_stock_alerts_fk" FOREIGN KEY ("stock_alerts_id") REFERENCES "public"."stock_alerts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discount_products_fk" FOREIGN KEY ("discount_products_id") REFERENCES "public"."discount_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discount_categories_fk" FOREIGN KEY ("discount_categories_id") REFERENCES "public"."discount_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discount_redemptions_fk" FOREIGN KEY ("discount_redemptions_id") REFERENCES "public"."discount_redemptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_items_fk" FOREIGN KEY ("order_items_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_events_fk" FOREIGN KEY ("order_events_id") REFERENCES "public"."order_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payments_fk" FOREIGN KEY ("payments_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_returns_fk" FOREIGN KEY ("order_returns_id") REFERENCES "public"."order_returns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_return_photos_fk" FOREIGN KEY ("return_photos_id") REFERENCES "public"."return_photos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_inquiries_fk" FOREIGN KEY ("inquiries_id") REFERENCES "public"."inquiries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_orders_fk" FOREIGN KEY ("custom_orders_id") REFERENCES "public"."custom_orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_order_files_fk" FOREIGN KEY ("custom_order_files_id") REFERENCES "public"."custom_order_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_order_events_fk" FOREIGN KEY ("custom_order_events_id") REFERENCES "public"."custom_order_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_outbox_events_fk" FOREIGN KEY ("outbox_events_id") REFERENCES "public"."outbox_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sms_dispatch_keys_fk" FOREIGN KEY ("sms_dispatch_keys_id") REFERENCES "public"."sms_dispatch_keys"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_brands_fk" FOREIGN KEY ("brands_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_variants_fk" FOREIGN KEY ("product_variants_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tags_fk" FOREIGN KEY ("tags_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_discounts_fk" FOREIGN KEY ("discounts_id") REFERENCES "public"."discounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hat_models_fk" FOREIGN KEY ("hat_models_id") REFERENCES "public"."hat_models"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_fabrics_fk" FOREIGN KEY ("fabrics_id") REFERENCES "public"."fabrics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hat_sizes_fk" FOREIGN KEY ("hat_sizes_id") REFERENCES "public"."hat_sizes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_decoration_methods_fk" FOREIGN KEY ("decoration_methods_id") REFERENCES "public"."decoration_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_article_categories_fk" FOREIGN KEY ("article_categories_id") REFERENCES "public"."article_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faqs_fk" FOREIGN KEY ("faqs_id") REFERENCES "public"."faqs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_refunds_fk" FOREIGN KEY ("order_refunds_id") REFERENCES "public"."order_refunds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_settlements_fk" FOREIGN KEY ("payment_settlements_id") REFERENCES "public"."payment_settlements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_custom_order_adjustments_fk" FOREIGN KEY ("custom_order_adjustments_id") REFERENCES "public"."custom_order_adjustments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_invoices_fk" FOREIGN KEY ("payment_invoices_id") REFERENCES "public"."payment_invoices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_attempts_fk" FOREIGN KEY ("payment_attempts_id") REFERENCES "public"."payment_attempts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_refunds_fk" FOREIGN KEY ("payment_refunds_id") REFERENCES "public"."payment_refunds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_shipping_methods_fk" FOREIGN KEY ("shipping_methods_id") REFERENCES "public"."shipping_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sms_providers_fk" FOREIGN KEY ("sms_providers_id") REFERENCES "public"."sms_providers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_methods_fk" FOREIGN KEY ("payment_methods_id") REFERENCES "public"."payment_methods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_service_accounts_fk" FOREIGN KEY ("service_accounts_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notifications_fk" FOREIGN KEY ("notifications_id") REFERENCES "public"."notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sms_messages_fk" FOREIGN KEY ("sms_messages_id") REFERENCES "public"."sms_messages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_verifications_fk" FOREIGN KEY ("payment_verifications_id") REFERENCES "public"."payment_verifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_tasks_fk" FOREIGN KEY ("payment_tasks_id") REFERENCES "public"."payment_tasks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payment_events_fk" FOREIGN KEY ("payment_events_id") REFERENCES "public"."payment_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_staff_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_service_accounts_fk" FOREIGN KEY ("service_accounts_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_sections" ADD CONSTRAINT "home_page_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_banner_image_id_media_id_fk" FOREIGN KEY ("banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_page_v_version_sections" ADD CONSTRAINT "_home_page_v_version_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_page_v" ADD CONSTRAINT "_home_page_v_version_banner_image_id_media_id_fk" FOREIGN KEY ("version_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "navigation_items" ADD CONSTRAINT "navigation_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_channels_channels_placements" ADD CONSTRAINT "contact_channels_channels_placements_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."contact_channels_channels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "contact_channels_channels" ADD CONSTRAINT "contact_channels_channels_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."contact_channels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commerce_policy_returns_accepted_reasons" ADD CONSTRAINT "commerce_policy_returns_accepted_reasons_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."commerce_policy"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commerce_policy_rels" ADD CONSTRAINT "commerce_policy_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."commerce_policy"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "commerce_policy_rels" ADD CONSTRAINT "commerce_policy_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "sms_settings_admin_phones" ADD CONSTRAINT "sms_settings_admin_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."sms_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "custom_order_settings_quantity_tiers" ADD CONSTRAINT "custom_order_settings_quantity_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."custom_order_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "custom_order_settings_allowed_file_extensions" ADD CONSTRAINT "custom_order_settings_allowed_file_extensions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."custom_order_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "customers_status_idx" ON "customers" USING btree ("status");
  CREATE UNIQUE INDEX "customers_phone_idx" ON "customers" USING btree ("phone");
  CREATE INDEX "customers_updated_at_idx" ON "customers" USING btree ("updated_at");
  CREATE INDEX "customers_created_at_idx" ON "customers" USING btree ("created_at");
  CREATE UNIQUE INDEX "auth_challenges_token_idx" ON "auth_challenges" USING btree ("token");
  CREATE INDEX "auth_challenges_customer_idx" ON "auth_challenges" USING btree ("customer_id");
  CREATE INDEX "auth_challenges_purpose_idx" ON "auth_challenges" USING btree ("purpose");
  CREATE INDEX "auth_challenges_expires_at_idx" ON "auth_challenges" USING btree ("expires_at");
  CREATE INDEX "auth_challenges_updated_at_idx" ON "auth_challenges" USING btree ("updated_at");
  CREATE INDEX "auth_challenges_created_at_idx" ON "auth_challenges" USING btree ("created_at");
  CREATE INDEX "products_status_idx" ON "products" USING btree ("status");
  CREATE INDEX "products_brand_idx" ON "products" USING btree ("brand_id");
  CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");
  CREATE INDEX "products_search_key_idx" ON "products" USING btree ("search_key");
  CREATE INDEX "products_sales_score_idx" ON "products" USING btree ("sales_score");
  CREATE INDEX "products_updated_at_idx" ON "products" USING btree ("updated_at");
  CREATE INDEX "products_created_at_idx" ON "products" USING btree ("created_at");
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
  CREATE INDEX "carts_anonymous_session_id_idx" ON "carts" USING btree ("anonymous_session_id");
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
  CREATE INDEX "stock_alerts_customer_idx" ON "stock_alerts" USING btree ("customer_id");
  CREATE INDEX "stock_alerts_variant_idx" ON "stock_alerts" USING btree ("variant_id");
  CREATE INDEX "stock_alerts_status_idx" ON "stock_alerts" USING btree ("status");
  CREATE INDEX "stock_alerts_requested_at_idx" ON "stock_alerts" USING btree ("requested_at");
  CREATE INDEX "stock_alerts_next_attempt_at_idx" ON "stock_alerts" USING btree ("next_attempt_at");
  CREATE INDEX "stock_alerts_updated_at_idx" ON "stock_alerts" USING btree ("updated_at");
  CREATE INDEX "stock_alerts_created_at_idx" ON "stock_alerts" USING btree ("created_at");
  CREATE UNIQUE INDEX "customer_variant_idx" ON "stock_alerts" USING btree ("customer_id","variant_id");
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
  CREATE INDEX "orders_tracking_code_idx" ON "orders" USING btree ("tracking_code");
  CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id");
  CREATE INDEX "orders_payment_deadline_idx" ON "orders" USING btree ("payment_deadline");
  CREATE UNIQUE INDEX "orders_number_idx" ON "orders" USING btree ("number");
  CREATE INDEX "orders_idempotency_key_idx" ON "orders" USING btree ("idempotency_key");
  CREATE UNIQUE INDEX "orders_source_cart_idx" ON "orders" USING btree ("source_cart_id");
  CREATE INDEX "orders_stock_released_at_idx" ON "orders" USING btree ("stock_released_at");
  CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE UNIQUE INDEX "customer_idempotencyKey_idx" ON "orders" USING btree ("customer_id","idempotency_key");
  CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");
  CREATE INDEX "order_items_product_idx" ON "order_items" USING btree ("product_id");
  CREATE INDEX "order_items_variant_idx" ON "order_items" USING btree ("variant_id");
  CREATE INDEX "order_items_updated_at_idx" ON "order_items" USING btree ("updated_at");
  CREATE INDEX "order_items_created_at_idx" ON "order_items" USING btree ("created_at");
  CREATE INDEX "order_events_order_idx" ON "order_events" USING btree ("order_id");
  CREATE INDEX "order_events_type_idx" ON "order_events" USING btree ("type");
  CREATE INDEX "order_events_updated_at_idx" ON "order_events" USING btree ("updated_at");
  CREATE INDEX "order_events_created_at_idx" ON "order_events" USING btree ("created_at");
  CREATE INDEX "payments_target_type_idx" ON "payments" USING btree ("target_type");
  CREATE INDEX "payments_purpose_idx" ON "payments" USING btree ("purpose");
  CREATE INDEX "payments_order_idx" ON "payments" USING btree ("order_id");
  CREATE INDEX "payments_custom_order_idx" ON "payments" USING btree ("custom_order_id");
  CREATE UNIQUE INDEX "payments_invoice_idx" ON "payments" USING btree ("invoice_id");
  CREATE INDEX "payments_status_idx" ON "payments" USING btree ("status");
  CREATE INDEX "payments_updated_at_idx" ON "payments" USING btree ("updated_at");
  CREATE INDEX "payments_created_at_idx" ON "payments" USING btree ("created_at");
  CREATE UNIQUE INDEX "order_purpose_idx" ON "payments" USING btree ("order_id","purpose") WHERE "order_id" IS NOT NULL;
  CREATE UNIQUE INDEX "customOrder_purpose_idx" ON "payments" USING btree ("custom_order_id","purpose") WHERE "custom_order_id" IS NOT NULL;
  CREATE INDEX "order_returns_order_idx" ON "order_returns" USING btree ("order_id");
  CREATE INDEX "order_returns_customer_idx" ON "order_returns" USING btree ("customer_id");
  CREATE INDEX "order_returns_order_item_idx" ON "order_returns" USING btree ("order_item_id");
  CREATE INDEX "order_returns_reason_idx" ON "order_returns" USING btree ("reason");
  CREATE INDEX "order_returns_status_idx" ON "order_returns" USING btree ("status");
  CREATE INDEX "order_returns_decided_by_idx" ON "order_returns" USING btree ("decided_by_id");
  CREATE INDEX "order_returns_closed_by_idx" ON "order_returns" USING btree ("closed_by_id");
  CREATE UNIQUE INDEX "order_returns_refund_idx" ON "order_returns" USING btree ("refund_id");
  CREATE INDEX "order_returns_created_at_idx" ON "order_returns" USING btree ("created_at");
  CREATE INDEX "order_returns_updated_at_idx" ON "order_returns" USING btree ("updated_at");
  CREATE INDEX "return_photos_order_return_idx" ON "return_photos" USING btree ("order_return_id");
  CREATE INDEX "return_photos_updated_at_idx" ON "return_photos" USING btree ("updated_at");
  CREATE INDEX "return_photos_created_at_idx" ON "return_photos" USING btree ("created_at");
  CREATE UNIQUE INDEX "return_photos_filename_idx" ON "return_photos" USING btree ("filename");
  CREATE INDEX "reviews_status_idx" ON "reviews" USING btree ("status");
  CREATE INDEX "reviews_moderated_by_idx" ON "reviews" USING btree ("moderated_by_id");
  CREATE INDEX "reviews_customer_idx" ON "reviews" USING btree ("customer_id");
  CREATE INDEX "reviews_product_idx" ON "reviews" USING btree ("product_id");
  CREATE INDEX "reviews_order_item_idx" ON "reviews" USING btree ("order_item_id");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE UNIQUE INDEX "customer_product_1_idx" ON "reviews" USING btree ("customer_id","product_id");
  CREATE INDEX "inquiries_created_at_idx" ON "inquiries" USING btree ("created_at");
  CREATE INDEX "inquiries_status_idx" ON "inquiries" USING btree ("status");
  CREATE INDEX "inquiries_kind_idx" ON "inquiries" USING btree ("kind");
  CREATE INDEX "inquiries_updated_at_idx" ON "inquiries" USING btree ("updated_at");
  CREATE INDEX "custom_orders_tracking_code_idx" ON "custom_orders" USING btree ("tracking_code");
  CREATE INDEX "custom_orders_customer_idx" ON "custom_orders" USING btree ("customer_id");
  CREATE INDEX "custom_orders_deposit_deadline_idx" ON "custom_orders" USING btree ("deposit_deadline");
  CREATE UNIQUE INDEX "custom_orders_number_idx" ON "custom_orders" USING btree ("number");
  CREATE INDEX "custom_orders_idempotency_key_idx" ON "custom_orders" USING btree ("idempotency_key");
  CREATE INDEX "custom_orders_status_idx" ON "custom_orders" USING btree ("status");
  CREATE INDEX "custom_orders_created_at_idx" ON "custom_orders" USING btree ("created_at");
  CREATE INDEX "custom_orders_updated_at_idx" ON "custom_orders" USING btree ("updated_at");
  CREATE UNIQUE INDEX "customer_idempotencyKey_1_idx" ON "custom_orders" USING btree ("customer_id","idempotency_key");
  CREATE INDEX "custom_order_files_custom_order_idx" ON "custom_order_files" USING btree ("custom_order_id");
  CREATE INDEX "custom_order_files_placement_code_idx" ON "custom_order_files" USING btree ("placement_code");
  CREATE INDEX "custom_order_files_active_idx" ON "custom_order_files" USING btree ("active");
  CREATE INDEX "custom_order_files_updated_at_idx" ON "custom_order_files" USING btree ("updated_at");
  CREATE INDEX "custom_order_files_created_at_idx" ON "custom_order_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "custom_order_files_filename_idx" ON "custom_order_files" USING btree ("filename");
  CREATE INDEX "custom_order_events_custom_order_idx" ON "custom_order_events" USING btree ("custom_order_id");
  CREATE INDEX "custom_order_events_type_idx" ON "custom_order_events" USING btree ("type");
  CREATE INDEX "custom_order_events_updated_at_idx" ON "custom_order_events" USING btree ("updated_at");
  CREATE INDEX "custom_order_events_created_at_idx" ON "custom_order_events" USING btree ("created_at");
  CREATE INDEX "outbox_events_type_idx" ON "outbox_events" USING btree ("type");
  CREATE INDEX "outbox_events_aggregate_idx" ON "outbox_events" USING btree ("aggregate");
  CREATE INDEX "outbox_events_aggregate_id_idx" ON "outbox_events" USING btree ("aggregate_id");
  CREATE INDEX "outbox_events_status_idx" ON "outbox_events" USING btree ("status");
  CREATE INDEX "outbox_events_next_attempt_at_idx" ON "outbox_events" USING btree ("next_attempt_at");
  CREATE INDEX "outbox_events_updated_at_idx" ON "outbox_events" USING btree ("updated_at");
  CREATE INDEX "outbox_events_created_at_idx" ON "outbox_events" USING btree ("created_at");
  CREATE UNIQUE INDEX "sms_dispatch_keys_key_idx" ON "sms_dispatch_keys" USING btree ("key");
  CREATE INDEX "sms_dispatch_keys_message_idx" ON "sms_dispatch_keys" USING btree ("message_id");
  CREATE INDEX "sms_dispatch_keys_updated_at_idx" ON "sms_dispatch_keys" USING btree ("updated_at");
  CREATE INDEX "sms_dispatch_keys_created_at_idx" ON "sms_dispatch_keys" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "media" USING btree ("sizes_thumbnail_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_large_sizes_large_filename_idx" ON "media" USING btree ("sizes_large_filename");
  CREATE INDEX "categories_active_idx" ON "categories" USING btree ("active");
  CREATE INDEX "categories_show_on_home_idx" ON "categories" USING btree ("show_on_home");
  CREATE INDEX "categories_sort_order_idx" ON "categories" USING btree ("sort_order");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "categories_image_idx" ON "categories" USING btree ("image_id");
  CREATE UNIQUE INDEX "categories_slug_idx" ON "categories" USING btree ("slug");
  CREATE INDEX "categories_updated_at_idx" ON "categories" USING btree ("updated_at");
  CREATE INDEX "categories_created_at_idx" ON "categories" USING btree ("created_at");
  CREATE INDEX "brands_logo_idx" ON "brands" USING btree ("logo_id");
  CREATE UNIQUE INDEX "brands_slug_idx" ON "brands" USING btree ("slug");
  CREATE INDEX "brands_updated_at_idx" ON "brands" USING btree ("updated_at");
  CREATE INDEX "brands_created_at_idx" ON "brands" USING btree ("created_at");
  CREATE INDEX "product_variants_pricing_tiers_order_idx" ON "product_variants_pricing_tiers" USING btree ("_order");
  CREATE INDEX "product_variants_pricing_tiers_parent_id_idx" ON "product_variants_pricing_tiers" USING btree ("_parent_id");
  CREATE INDEX "product_variants_active_idx" ON "product_variants" USING btree ("active");
  CREATE INDEX "product_variants_product_idx" ON "product_variants" USING btree ("product_id");
  CREATE UNIQUE INDEX "product_variants_sku_idx" ON "product_variants" USING btree ("sku");
  CREATE INDEX "product_variants_stock_quantity_idx" ON "product_variants" USING btree ("stock_quantity");
  CREATE INDEX "product_variants_sale_until_idx" ON "product_variants" USING btree ("sale_until");
  CREATE INDEX "product_variants_sale_live_idx" ON "product_variants" USING btree ("sale_live");
  CREATE INDEX "product_variants_updated_at_idx" ON "product_variants" USING btree ("updated_at");
  CREATE INDEX "product_variants_created_at_idx" ON "product_variants" USING btree ("created_at");
  CREATE INDEX "tags_group_idx" ON "tags" USING btree ("group");
  CREATE UNIQUE INDEX "tags_slug_idx" ON "tags" USING btree ("slug");
  CREATE INDEX "tags_updated_at_idx" ON "tags" USING btree ("updated_at");
  CREATE INDEX "tags_created_at_idx" ON "tags" USING btree ("created_at");
  CREATE INDEX "discounts_active_idx" ON "discounts" USING btree ("active");
  CREATE UNIQUE INDEX "discounts_code_idx" ON "discounts" USING btree ("code");
  CREATE INDEX "discounts_starts_at_idx" ON "discounts" USING btree ("starts_at");
  CREATE INDEX "discounts_ends_at_idx" ON "discounts" USING btree ("ends_at");
  CREATE INDEX "discounts_scope_idx" ON "discounts" USING btree ("scope");
  CREATE INDEX "discounts_updated_at_idx" ON "discounts" USING btree ("updated_at");
  CREATE INDEX "discounts_created_at_idx" ON "discounts" USING btree ("created_at");
  CREATE INDEX "hat_models_placements_order_idx" ON "hat_models_placements" USING btree ("_order");
  CREATE INDEX "hat_models_placements_parent_id_idx" ON "hat_models_placements" USING btree ("_parent_id");
  CREATE INDEX "hat_models_active_idx" ON "hat_models" USING btree ("active");
  CREATE INDEX "hat_models_sort_order_idx" ON "hat_models" USING btree ("sort_order");
  CREATE INDEX "hat_models_image_idx" ON "hat_models" USING btree ("image_id");
  CREATE UNIQUE INDEX "hat_models_slug_idx" ON "hat_models" USING btree ("slug");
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
  CREATE INDEX "hat_sizes_active_idx" ON "hat_sizes" USING btree ("active");
  CREATE INDEX "hat_sizes_sort_order_idx" ON "hat_sizes" USING btree ("sort_order");
  CREATE INDEX "hat_sizes_updated_at_idx" ON "hat_sizes" USING btree ("updated_at");
  CREATE INDEX "hat_sizes_created_at_idx" ON "hat_sizes" USING btree ("created_at");
  CREATE INDEX "decoration_methods_active_idx" ON "decoration_methods" USING btree ("active");
  CREATE INDEX "decoration_methods_sort_order_idx" ON "decoration_methods" USING btree ("sort_order");
  CREATE INDEX "decoration_methods_updated_at_idx" ON "decoration_methods" USING btree ("updated_at");
  CREATE INDEX "decoration_methods_created_at_idx" ON "decoration_methods" USING btree ("created_at");
  CREATE INDEX "article_categories_active_idx" ON "article_categories" USING btree ("active");
  CREATE UNIQUE INDEX "article_categories_slug_idx" ON "article_categories" USING btree ("slug");
  CREATE INDEX "article_categories_updated_at_idx" ON "article_categories" USING btree ("updated_at");
  CREATE INDEX "article_categories_created_at_idx" ON "article_categories" USING btree ("created_at");
  CREATE INDEX "articles_category_idx" ON "articles" USING btree ("category_id");
  CREATE INDEX "articles_author_idx" ON "articles" USING btree ("author_id");
  CREATE INDEX "articles_published_at_idx" ON "articles" USING btree ("published_at");
  CREATE INDEX "articles_published_by_idx" ON "articles" USING btree ("published_by_id");
  CREATE INDEX "articles_featured_image_idx" ON "articles" USING btree ("featured_image_id");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE INDEX "articles__status_idx" ON "articles" USING btree ("_status");
  CREATE INDEX "_articles_v_parent_idx" ON "_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_category_idx" ON "_articles_v" USING btree ("version_category_id");
  CREATE INDEX "_articles_v_version_version_author_idx" ON "_articles_v" USING btree ("version_author_id");
  CREATE INDEX "_articles_v_version_version_published_at_idx" ON "_articles_v" USING btree ("version_published_at");
  CREATE INDEX "_articles_v_version_version_published_by_idx" ON "_articles_v" USING btree ("version_published_by_id");
  CREATE INDEX "_articles_v_version_version_featured_image_idx" ON "_articles_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_articles_v_version_version_slug_idx" ON "_articles_v" USING btree ("version_slug");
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
  CREATE INDEX "faqs_published_idx" ON "faqs" USING btree ("published");
  CREATE INDEX "faqs_sort_order_idx" ON "faqs" USING btree ("sort_order");
  CREATE INDEX "faqs_category_idx" ON "faqs" USING btree ("category");
  CREATE INDEX "faqs_updated_at_idx" ON "faqs" USING btree ("updated_at");
  CREATE INDEX "faqs_created_at_idx" ON "faqs" USING btree ("created_at");
  CREATE INDEX "order_refunds_payment_idx" ON "order_refunds" USING btree ("payment_id");
  CREATE INDEX "order_refunds_cause_idx" ON "order_refunds" USING btree ("cause");
  CREATE UNIQUE INDEX "order_refunds_provider_reference_idx" ON "order_refunds" USING btree ("provider_reference");
  CREATE INDEX "order_refunds_status_idx" ON "order_refunds" USING btree ("status");
  CREATE INDEX "order_refunds_requested_by_idx" ON "order_refunds" USING btree ("requested_by_id");
  CREATE INDEX "order_refunds_outcome_idx" ON "order_refunds" USING btree ("outcome");
  CREATE INDEX "order_refunds_recorded_by_idx" ON "order_refunds" USING btree ("recorded_by_id");
  CREATE INDEX "order_refunds_updated_at_idx" ON "order_refunds" USING btree ("updated_at");
  CREATE INDEX "order_refunds_created_at_idx" ON "order_refunds" USING btree ("created_at");
  CREATE UNIQUE INDEX "payment_settlements_attempt_idx" ON "payment_settlements" USING btree ("attempt");
  CREATE INDEX "payment_settlements_invoice_idx" ON "payment_settlements" USING btree ("invoice_id");
  CREATE INDEX "payment_settlements_payment_idx" ON "payment_settlements" USING btree ("payment_id");
  CREATE INDEX "payment_settlements_kind_idx" ON "payment_settlements" USING btree ("kind");
  CREATE INDEX "payment_settlements_updated_at_idx" ON "payment_settlements" USING btree ("updated_at");
  CREATE INDEX "payment_settlements_created_at_idx" ON "payment_settlements" USING btree ("created_at");
  CREATE INDEX "custom_order_adjustments_custom_order_idx" ON "custom_order_adjustments" USING btree ("custom_order_id");
  CREATE INDEX "custom_order_adjustments_updated_at_idx" ON "custom_order_adjustments" USING btree ("updated_at");
  CREATE INDEX "custom_order_adjustments_created_at_idx" ON "custom_order_adjustments" USING btree ("created_at");
  CREATE INDEX "payment_invoices_items_order_idx" ON "payment_invoices_items" USING btree ("_order");
  CREATE INDEX "payment_invoices_items_parent_id_idx" ON "payment_invoices_items" USING btree ("_parent_id");
  CREATE INDEX "payment_invoices_status_idx" ON "payment_invoices" USING btree ("status");
  CREATE INDEX "payment_invoices_ref_ref_type_idx" ON "payment_invoices" USING btree ("ref_type");
  CREATE INDEX "payment_invoices_ref_ref_ref_id_idx" ON "payment_invoices" USING btree ("ref_ref_id");
  CREATE INDEX "payment_invoices_owner_idx" ON "payment_invoices" USING btree ("owner_id");
  CREATE INDEX "payment_invoices_paid_attempt_idx" ON "payment_invoices" USING btree ("paid_attempt_id");
  CREATE INDEX "payment_invoices_delivery_delivery_status_idx" ON "payment_invoices" USING btree ("delivery_status");
  CREATE INDEX "payment_invoices_updated_at_idx" ON "payment_invoices" USING btree ("updated_at");
  CREATE INDEX "payment_invoices_created_at_idx" ON "payment_invoices" USING btree ("created_at");
  CREATE INDEX "payment_attempts_status_idx" ON "payment_attempts" USING btree ("status");
  CREATE INDEX "payment_attempts_reviewed_by_idx" ON "payment_attempts" USING btree ("reviewed_by_id");
  CREATE INDEX "payment_attempts_invoice_idx" ON "payment_attempts" USING btree ("invoice_id");
  CREATE INDEX "payment_attempts_method_idx" ON "payment_attempts" USING btree ("method_id");
  CREATE UNIQUE INDEX "payment_attempts_idempotency_scope_idx" ON "payment_attempts" USING btree ("idempotency_scope");
  CREATE INDEX "payment_attempts_authority_idx" ON "payment_attempts" USING btree ("authority");
  CREATE INDEX "payment_attempts_expires_at_idx" ON "payment_attempts" USING btree ("expires_at");
  CREATE UNIQUE INDEX "payment_attempts_authority_key_idx" ON "payment_attempts" USING btree ("authority_key");
  CREATE INDEX "payment_attempts_updated_at_idx" ON "payment_attempts" USING btree ("updated_at");
  CREATE INDEX "payment_attempts_created_at_idx" ON "payment_attempts" USING btree ("created_at");
  CREATE INDEX "payment_refunds_status_idx" ON "payment_refunds" USING btree ("status");
  CREATE INDEX "payment_refunds_recorded_by_idx" ON "payment_refunds" USING btree ("recorded_by_id");
  CREATE INDEX "payment_refunds_invoice_idx" ON "payment_refunds" USING btree ("invoice_id");
  CREATE INDEX "payment_refunds_attempt_idx" ON "payment_refunds" USING btree ("attempt_id");
  CREATE INDEX "payment_refunds_updated_at_idx" ON "payment_refunds" USING btree ("updated_at");
  CREATE INDEX "payment_refunds_created_at_idx" ON "payment_refunds" USING btree ("created_at");
  CREATE INDEX "shipping_methods_provinces_order_idx" ON "shipping_methods_provinces" USING btree ("order");
  CREATE INDEX "shipping_methods_provinces_parent_idx" ON "shipping_methods_provinces" USING btree ("parent_id");
  CREATE INDEX "shipping_methods_active_idx" ON "shipping_methods" USING btree ("active");
  CREATE INDEX "shipping_methods_sort_order_idx" ON "shipping_methods" USING btree ("sort_order");
  CREATE UNIQUE INDEX "shipping_methods_code_idx" ON "shipping_methods" USING btree ("code");
  CREATE INDEX "shipping_methods_available_in_idx" ON "shipping_methods" USING btree ("available_in");
  CREATE INDEX "shipping_methods_updated_at_idx" ON "shipping_methods" USING btree ("updated_at");
  CREATE INDEX "shipping_methods_created_at_idx" ON "shipping_methods" USING btree ("created_at");
  CREATE INDEX "sms_providers_is_active_idx" ON "sms_providers" USING btree ("is_active");
  CREATE INDEX "sms_providers_type_idx" ON "sms_providers" USING btree ("type");
  CREATE INDEX "sms_providers_updated_at_idx" ON "sms_providers" USING btree ("updated_at");
  CREATE INDEX "sms_providers_created_at_idx" ON "sms_providers" USING btree ("created_at");
  CREATE INDEX "payment_methods_cards_order_idx" ON "payment_methods_cards" USING btree ("_order");
  CREATE INDEX "payment_methods_cards_parent_id_idx" ON "payment_methods_cards" USING btree ("_parent_id");
  CREATE INDEX "payment_methods_is_enabled_idx" ON "payment_methods" USING btree ("is_enabled");
  CREATE INDEX "payment_methods_sort_order_idx" ON "payment_methods" USING btree ("sort_order");
  CREATE INDEX "payment_methods_type_idx" ON "payment_methods" USING btree ("type");
  CREATE INDEX "payment_methods_updated_at_idx" ON "payment_methods" USING btree ("updated_at");
  CREATE INDEX "payment_methods_created_at_idx" ON "payment_methods" USING btree ("created_at");
  CREATE INDEX "staff_sessions_order_idx" ON "staff_sessions" USING btree ("_order");
  CREATE INDEX "staff_sessions_parent_id_idx" ON "staff_sessions" USING btree ("_parent_id");
  CREATE INDEX "staff_role_idx" ON "staff" USING btree ("role");
  CREATE INDEX "staff_status_idx" ON "staff" USING btree ("status");
  CREATE INDEX "staff_updated_at_idx" ON "staff" USING btree ("updated_at");
  CREATE INDEX "staff_created_at_idx" ON "staff" USING btree ("created_at");
  CREATE UNIQUE INDEX "staff_username_idx" ON "staff" USING btree ("username");
  CREATE INDEX "service_accounts_scopes_order_idx" ON "service_accounts_scopes" USING btree ("order");
  CREATE INDEX "service_accounts_scopes_parent_idx" ON "service_accounts_scopes" USING btree ("parent_id");
  CREATE INDEX "service_accounts_active_idx" ON "service_accounts" USING btree ("active");
  CREATE UNIQUE INDEX "service_accounts_identifier_idx" ON "service_accounts" USING btree ("identifier");
  CREATE INDEX "service_accounts_updated_at_idx" ON "service_accounts" USING btree ("updated_at");
  CREATE INDEX "service_accounts_created_at_idx" ON "service_accounts" USING btree ("created_at");
  CREATE INDEX "notifications_type_idx" ON "notifications" USING btree ("type");
  CREATE INDEX "notifications_read_at_idx" ON "notifications" USING btree ("read_at");
  CREATE INDEX "notifications_created_at_idx" ON "notifications" USING btree ("created_at");
  CREATE INDEX "notifications_customer_idx" ON "notifications" USING btree ("customer_id");
  CREATE INDEX "notifications_order_idx" ON "notifications" USING btree ("order_id");
  CREATE INDEX "notifications_custom_order_idx" ON "notifications" USING btree ("custom_order_id");
  CREATE UNIQUE INDEX "notifications_event_key_idx" ON "notifications" USING btree ("event_key");
  CREATE INDEX "notifications_updated_at_idx" ON "notifications" USING btree ("updated_at");
  CREATE INDEX "sms_messages_status_idx" ON "sms_messages" USING btree ("status");
  CREATE INDEX "sms_messages_receptor_idx" ON "sms_messages" USING btree ("receptor");
  CREATE INDEX "sms_messages_template_idx" ON "sms_messages" USING btree ("template");
  CREATE INDEX "sms_messages_provider_idx" ON "sms_messages" USING btree ("provider_id");
  CREATE INDEX "sms_messages_next_attempt_at_idx" ON "sms_messages" USING btree ("next_attempt_at");
  CREATE INDEX "sms_messages_claimed_at_idx" ON "sms_messages" USING btree ("claimed_at");
  CREATE INDEX "sms_messages_expires_at_idx" ON "sms_messages" USING btree ("expires_at");
  CREATE INDEX "sms_messages_updated_at_idx" ON "sms_messages" USING btree ("updated_at");
  CREATE INDEX "sms_messages_created_at_idx" ON "sms_messages" USING btree ("created_at");
  CREATE INDEX "payment_verifications_attempt_idx" ON "payment_verifications" USING btree ("attempt_id");
  CREATE INDEX "payment_verifications_authority_idx" ON "payment_verifications" USING btree ("authority");
  CREATE UNIQUE INDEX "payment_verifications_success_key_idx" ON "payment_verifications" USING btree ("success_key");
  CREATE INDEX "payment_verifications_updated_at_idx" ON "payment_verifications" USING btree ("updated_at");
  CREATE INDEX "payment_verifications_created_at_idx" ON "payment_verifications" USING btree ("created_at");
  CREATE INDEX "payment_tasks_status_idx" ON "payment_tasks" USING btree ("status");
  CREATE INDEX "payment_tasks_run_after_idx" ON "payment_tasks" USING btree ("run_after");
  CREATE INDEX "payment_tasks_claimed_at_idx" ON "payment_tasks" USING btree ("claimed_at");
  CREATE INDEX "payment_tasks_attempt_idx" ON "payment_tasks" USING btree ("attempt_id");
  CREATE INDEX "payment_tasks_updated_at_idx" ON "payment_tasks" USING btree ("updated_at");
  CREATE INDEX "payment_tasks_created_at_idx" ON "payment_tasks" USING btree ("created_at");
  CREATE INDEX "payment_events_dispatched_at_idx" ON "payment_events" USING btree ("dispatched_at");
  CREATE INDEX "payment_events_name_idx" ON "payment_events" USING btree ("name");
  CREATE INDEX "payment_events_invoice_idx" ON "payment_events" USING btree ("invoice_id");
  CREATE INDEX "payment_events_updated_at_idx" ON "payment_events" USING btree ("updated_at");
  CREATE INDEX "payment_events_created_at_idx" ON "payment_events" USING btree ("created_at");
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
  CREATE INDEX "payload_locked_documents_rels_customers_id_idx" ON "payload_locked_documents_rels" USING btree ("customers_id");
  CREATE INDEX "payload_locked_documents_rels_auth_challenges_id_idx" ON "payload_locked_documents_rels" USING btree ("auth_challenges_id");
  CREATE INDEX "payload_locked_documents_rels_products_id_idx" ON "payload_locked_documents_rels" USING btree ("products_id");
  CREATE INDEX "payload_locked_documents_rels_product_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("product_categories_id");
  CREATE INDEX "payload_locked_documents_rels_product_media_id_idx" ON "payload_locked_documents_rels" USING btree ("product_media_id");
  CREATE INDEX "payload_locked_documents_rels_product_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("product_tags_id");
  CREATE INDEX "payload_locked_documents_rels_addresses_id_idx" ON "payload_locked_documents_rels" USING btree ("addresses_id");
  CREATE INDEX "payload_locked_documents_rels_carts_id_idx" ON "payload_locked_documents_rels" USING btree ("carts_id");
  CREATE INDEX "payload_locked_documents_rels_cart_items_id_idx" ON "payload_locked_documents_rels" USING btree ("cart_items_id");
  CREATE INDEX "payload_locked_documents_rels_wishlist_items_id_idx" ON "payload_locked_documents_rels" USING btree ("wishlist_items_id");
  CREATE INDEX "payload_locked_documents_rels_stock_alerts_id_idx" ON "payload_locked_documents_rels" USING btree ("stock_alerts_id");
  CREATE INDEX "payload_locked_documents_rels_discount_products_id_idx" ON "payload_locked_documents_rels" USING btree ("discount_products_id");
  CREATE INDEX "payload_locked_documents_rels_discount_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("discount_categories_id");
  CREATE INDEX "payload_locked_documents_rels_discount_redemptions_id_idx" ON "payload_locked_documents_rels" USING btree ("discount_redemptions_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_order_items_id_idx" ON "payload_locked_documents_rels" USING btree ("order_items_id");
  CREATE INDEX "payload_locked_documents_rels_order_events_id_idx" ON "payload_locked_documents_rels" USING btree ("order_events_id");
  CREATE INDEX "payload_locked_documents_rels_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("payments_id");
  CREATE INDEX "payload_locked_documents_rels_order_returns_id_idx" ON "payload_locked_documents_rels" USING btree ("order_returns_id");
  CREATE INDEX "payload_locked_documents_rels_return_photos_id_idx" ON "payload_locked_documents_rels" USING btree ("return_photos_id");
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");
  CREATE INDEX "payload_locked_documents_rels_inquiries_id_idx" ON "payload_locked_documents_rels" USING btree ("inquiries_id");
  CREATE INDEX "payload_locked_documents_rels_custom_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_orders_id");
  CREATE INDEX "payload_locked_documents_rels_custom_order_files_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_order_files_id");
  CREATE INDEX "payload_locked_documents_rels_custom_order_events_id_idx" ON "payload_locked_documents_rels" USING btree ("custom_order_events_id");
  CREATE INDEX "payload_locked_documents_rels_outbox_events_id_idx" ON "payload_locked_documents_rels" USING btree ("outbox_events_id");
  CREATE INDEX "payload_locked_documents_rels_sms_dispatch_keys_id_idx" ON "payload_locked_documents_rels" USING btree ("sms_dispatch_keys_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("categories_id");
  CREATE INDEX "payload_locked_documents_rels_brands_id_idx" ON "payload_locked_documents_rels" USING btree ("brands_id");
  CREATE INDEX "payload_locked_documents_rels_product_variants_id_idx" ON "payload_locked_documents_rels" USING btree ("product_variants_id");
  CREATE INDEX "payload_locked_documents_rels_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("tags_id");
  CREATE INDEX "payload_locked_documents_rels_discounts_id_idx" ON "payload_locked_documents_rels" USING btree ("discounts_id");
  CREATE INDEX "payload_locked_documents_rels_hat_models_id_idx" ON "payload_locked_documents_rels" USING btree ("hat_models_id");
  CREATE INDEX "payload_locked_documents_rels_fabrics_id_idx" ON "payload_locked_documents_rels" USING btree ("fabrics_id");
  CREATE INDEX "payload_locked_documents_rels_hat_sizes_id_idx" ON "payload_locked_documents_rels" USING btree ("hat_sizes_id");
  CREATE INDEX "payload_locked_documents_rels_decoration_methods_id_idx" ON "payload_locked_documents_rels" USING btree ("decoration_methods_id");
  CREATE INDEX "payload_locked_documents_rels_article_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("article_categories_id");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_locked_documents_rels" USING btree ("faqs_id");
  CREATE INDEX "payload_locked_documents_rels_order_refunds_id_idx" ON "payload_locked_documents_rels" USING btree ("order_refunds_id");
  CREATE INDEX "payload_locked_documents_rels_payment_settlements_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_settlements_id");
  CREATE INDEX "payload_locked_documents_rels_custom_order_adjustments_i_idx" ON "payload_locked_documents_rels" USING btree ("custom_order_adjustments_id");
  CREATE INDEX "payload_locked_documents_rels_payment_invoices_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_invoices_id");
  CREATE INDEX "payload_locked_documents_rels_payment_attempts_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_attempts_id");
  CREATE INDEX "payload_locked_documents_rels_payment_refunds_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_refunds_id");
  CREATE INDEX "payload_locked_documents_rels_shipping_methods_id_idx" ON "payload_locked_documents_rels" USING btree ("shipping_methods_id");
  CREATE INDEX "payload_locked_documents_rels_sms_providers_id_idx" ON "payload_locked_documents_rels" USING btree ("sms_providers_id");
  CREATE INDEX "payload_locked_documents_rels_payment_methods_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_methods_id");
  CREATE INDEX "payload_locked_documents_rels_staff_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_id");
  CREATE INDEX "payload_locked_documents_rels_service_accounts_id_idx" ON "payload_locked_documents_rels" USING btree ("service_accounts_id");
  CREATE INDEX "payload_locked_documents_rels_notifications_id_idx" ON "payload_locked_documents_rels" USING btree ("notifications_id");
  CREATE INDEX "payload_locked_documents_rels_sms_messages_id_idx" ON "payload_locked_documents_rels" USING btree ("sms_messages_id");
  CREATE INDEX "payload_locked_documents_rels_payment_verifications_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_verifications_id");
  CREATE INDEX "payload_locked_documents_rels_payment_tasks_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_tasks_id");
  CREATE INDEX "payload_locked_documents_rels_payment_events_id_idx" ON "payload_locked_documents_rels" USING btree ("payment_events_id");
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
  CREATE INDEX "home_page_sections_order_idx" ON "home_page_sections" USING btree ("_order");
  CREATE INDEX "home_page_sections_parent_id_idx" ON "home_page_sections" USING btree ("_parent_id");
  CREATE INDEX "home_page_banner_image_idx" ON "home_page" USING btree ("banner_image_id");
  CREATE INDEX "home_page__status_idx" ON "home_page" USING btree ("_status");
  CREATE INDEX "_home_page_v_version_sections_order_idx" ON "_home_page_v_version_sections" USING btree ("_order");
  CREATE INDEX "_home_page_v_version_sections_parent_id_idx" ON "_home_page_v_version_sections" USING btree ("_parent_id");
  CREATE INDEX "_home_page_v_version_version_banner_image_idx" ON "_home_page_v" USING btree ("version_banner_image_id");
  CREATE INDEX "_home_page_v_version_version__status_idx" ON "_home_page_v" USING btree ("version__status");
  CREATE INDEX "_home_page_v_created_at_idx" ON "_home_page_v" USING btree ("created_at");
  CREATE INDEX "_home_page_v_updated_at_idx" ON "_home_page_v" USING btree ("updated_at");
  CREATE INDEX "_home_page_v_latest_idx" ON "_home_page_v" USING btree ("latest");
  CREATE INDEX "_home_page_v_autosave_idx" ON "_home_page_v" USING btree ("autosave");
  CREATE INDEX "navigation_items_order_idx" ON "navigation_items" USING btree ("_order");
  CREATE INDEX "navigation_items_parent_id_idx" ON "navigation_items" USING btree ("_parent_id");
  CREATE INDEX "contact_channels_channels_placements_order_idx" ON "contact_channels_channels_placements" USING btree ("order");
  CREATE INDEX "contact_channels_channels_placements_parent_idx" ON "contact_channels_channels_placements" USING btree ("parent_id");
  CREATE INDEX "contact_channels_channels_order_idx" ON "contact_channels_channels" USING btree ("_order");
  CREATE INDEX "contact_channels_channels_parent_id_idx" ON "contact_channels_channels" USING btree ("_parent_id");
  CREATE INDEX "commerce_policy_returns_accepted_reasons_order_idx" ON "commerce_policy_returns_accepted_reasons" USING btree ("order");
  CREATE INDEX "commerce_policy_returns_accepted_reasons_parent_idx" ON "commerce_policy_returns_accepted_reasons" USING btree ("parent_id");
  CREATE INDEX "commerce_policy_rels_order_idx" ON "commerce_policy_rels" USING btree ("order");
  CREATE INDEX "commerce_policy_rels_parent_idx" ON "commerce_policy_rels" USING btree ("parent_id");
  CREATE INDEX "commerce_policy_rels_path_idx" ON "commerce_policy_rels" USING btree ("path");
  CREATE INDEX "commerce_policy_rels_categories_id_idx" ON "commerce_policy_rels" USING btree ("categories_id");
  CREATE INDEX "sms_settings_admin_phones_order_idx" ON "sms_settings_admin_phones" USING btree ("_order");
  CREATE INDEX "sms_settings_admin_phones_parent_id_idx" ON "sms_settings_admin_phones" USING btree ("_parent_id");
  CREATE INDEX "custom_order_settings_quantity_tiers_order_idx" ON "custom_order_settings_quantity_tiers" USING btree ("_order");
  CREATE INDEX "custom_order_settings_quantity_tiers_parent_id_idx" ON "custom_order_settings_quantity_tiers" USING btree ("_parent_id");
  CREATE INDEX "custom_order_settings_allowed_file_extensions_order_idx" ON "custom_order_settings_allowed_file_extensions" USING btree ("order");
  CREATE INDEX "custom_order_settings_allowed_file_extensions_parent_idx" ON "custom_order_settings_allowed_file_extensions" USING btree ("parent_id");`)
  await db.execute(sql`
  CREATE SEQUENCE IF NOT EXISTS "commerce_order_number_seq" START WITH 1001;
  CREATE SEQUENCE IF NOT EXISTS "commerce_custom_order_number_seq" START WITH 1;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "customers" CASCADE;
  DROP TABLE "auth_challenges" CASCADE;
  DROP TABLE "products" CASCADE;
  DROP TABLE "product_categories" CASCADE;
  DROP TABLE "product_media" CASCADE;
  DROP TABLE "product_tags" CASCADE;
  DROP TABLE "addresses" CASCADE;
  DROP TABLE "carts" CASCADE;
  DROP TABLE "cart_items" CASCADE;
  DROP TABLE "wishlist_items" CASCADE;
  DROP TABLE "stock_alerts" CASCADE;
  DROP TABLE "discount_products" CASCADE;
  DROP TABLE "discount_categories" CASCADE;
  DROP TABLE "discount_redemptions" CASCADE;
  DROP TABLE "orders" CASCADE;
  DROP TABLE "order_items" CASCADE;
  DROP TABLE "order_events" CASCADE;
  DROP TABLE "payments" CASCADE;
  DROP TABLE "order_returns" CASCADE;
  DROP TABLE "return_photos" CASCADE;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "inquiries" CASCADE;
  DROP TABLE "custom_orders" CASCADE;
  DROP TABLE "custom_order_files" CASCADE;
  DROP TABLE "custom_order_events" CASCADE;
  DROP TABLE "outbox_events" CASCADE;
  DROP TABLE "sms_dispatch_keys" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "categories" CASCADE;
  DROP TABLE "brands" CASCADE;
  DROP TABLE "product_variants_pricing_tiers" CASCADE;
  DROP TABLE "product_variants" CASCADE;
  DROP TABLE "tags" CASCADE;
  DROP TABLE "discounts" CASCADE;
  DROP TABLE "hat_models_placements" CASCADE;
  DROP TABLE "hat_models" CASCADE;
  DROP TABLE "hat_models_rels" CASCADE;
  DROP TABLE "fabrics_colors" CASCADE;
  DROP TABLE "fabrics" CASCADE;
  DROP TABLE "hat_sizes" CASCADE;
  DROP TABLE "decoration_methods" CASCADE;
  DROP TABLE "article_categories" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "_articles_v" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "faqs" CASCADE;
  DROP TABLE "order_refunds" CASCADE;
  DROP TABLE "payment_settlements" CASCADE;
  DROP TABLE "custom_order_adjustments" CASCADE;
  DROP TABLE "payment_invoices_items" CASCADE;
  DROP TABLE "payment_invoices" CASCADE;
  DROP TABLE "payment_attempts" CASCADE;
  DROP TABLE "payment_refunds" CASCADE;
  DROP TABLE "shipping_methods_provinces" CASCADE;
  DROP TABLE "shipping_methods" CASCADE;
  DROP TABLE "sms_providers" CASCADE;
  DROP TABLE "payment_methods_cards" CASCADE;
  DROP TABLE "payment_methods" CASCADE;
  DROP TABLE "staff_sessions" CASCADE;
  DROP TABLE "staff" CASCADE;
  DROP TABLE "service_accounts_scopes" CASCADE;
  DROP TABLE "service_accounts" CASCADE;
  DROP TABLE "notifications" CASCADE;
  DROP TABLE "sms_messages" CASCADE;
  DROP TABLE "payment_verifications" CASCADE;
  DROP TABLE "payment_tasks" CASCADE;
  DROP TABLE "payment_events" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_jobs_log" CASCADE;
  DROP TABLE "payload_jobs" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "home_page_sections" CASCADE;
  DROP TABLE "home_page" CASCADE;
  DROP TABLE "_home_page_v_version_sections" CASCADE;
  DROP TABLE "_home_page_v" CASCADE;
  DROP TABLE "navigation_items" CASCADE;
  DROP TABLE "navigation" CASCADE;
  DROP TABLE "contact_channels_channels_placements" CASCADE;
  DROP TABLE "contact_channels_channels" CASCADE;
  DROP TABLE "contact_channels" CASCADE;
  DROP TABLE "store_settings" CASCADE;
  DROP TABLE "commerce_policy_returns_accepted_reasons" CASCADE;
  DROP TABLE "commerce_policy" CASCADE;
  DROP TABLE "commerce_policy_rels" CASCADE;
  DROP TABLE "sms_settings_admin_phones" CASCADE;
  DROP TABLE "sms_settings" CASCADE;
  DROP TABLE "legal_pages" CASCADE;
  DROP TABLE "custom_order_settings_quantity_tiers" CASCADE;
  DROP TABLE "custom_order_settings_allowed_file_extensions" CASCADE;
  DROP TABLE "custom_order_settings" CASCADE;
  DROP TABLE "payload_jobs_stats" CASCADE;
  DROP TYPE "public"."enum_customers_status";
  DROP TYPE "public"."enum_auth_challenges_purpose";
  DROP TYPE "public"."enum_products_status";
  DROP TYPE "public"."enum_carts_status";
  DROP TYPE "public"."enum_stock_alerts_status";
  DROP TYPE "public"."enum_orders_shipping_method_snapshot_provider";
  DROP TYPE "public"."enum_orders_shipping_method_snapshot_payment_mode";
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_order_items_pricing_snapshot_source";
  DROP TYPE "public"."enum_order_events_type";
  DROP TYPE "public"."enum_order_events_actor_type";
  DROP TYPE "public"."enum_payments_target_type";
  DROP TYPE "public"."enum_payments_purpose";
  DROP TYPE "public"."enum_payments_status";
  DROP TYPE "public"."enum_order_returns_reason";
  DROP TYPE "public"."enum_order_returns_status";
  DROP TYPE "public"."enum_reviews_status";
  DROP TYPE "public"."enum_inquiries_status";
  DROP TYPE "public"."enum_inquiries_kind";
  DROP TYPE "public"."enum_custom_orders_shipping_method_snapshot_provider";
  DROP TYPE "public"."enum_custom_orders_shipping_method_snapshot_payment_mode";
  DROP TYPE "public"."enum_custom_orders_status";
  DROP TYPE "public"."enum_custom_order_files_uploaded_by_type";
  DROP TYPE "public"."enum_custom_order_events_type";
  DROP TYPE "public"."enum_custom_order_events_from_status";
  DROP TYPE "public"."enum_custom_order_events_to_status";
  DROP TYPE "public"."enum_custom_order_events_actor";
  DROP TYPE "public"."enum_outbox_events_status";
  DROP TYPE "public"."enum_tags_group";
  DROP TYPE "public"."enum_discounts_kind";
  DROP TYPE "public"."enum_discounts_scope";
  DROP TYPE "public"."enum_articles_status";
  DROP TYPE "public"."enum__articles_v_version_status";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_faqs_category";
  DROP TYPE "public"."enum_order_refunds_cause";
  DROP TYPE "public"."enum_order_refunds_status";
  DROP TYPE "public"."enum_order_refunds_outcome";
  DROP TYPE "public"."enum_payment_settlements_kind";
  DROP TYPE "public"."enum_payment_invoices_items_unit_price_unit";
  DROP TYPE "public"."enum_payment_invoices_status";
  DROP TYPE "public"."enum_payment_invoices_amount_unit";
  DROP TYPE "public"."enum_payment_invoices_paid_amount_unit";
  DROP TYPE "public"."enum_payment_invoices_refunded_amount_unit";
  DROP TYPE "public"."enum_payment_invoices_delivery_status";
  DROP TYPE "public"."enum_payment_attempts_status";
  DROP TYPE "public"."enum_payment_attempts_base_amount_unit";
  DROP TYPE "public"."enum_payment_attempts_adjustment_amount_unit";
  DROP TYPE "public"."enum_payment_attempts_payable_amount_unit";
  DROP TYPE "public"."enum_payment_refunds_status";
  DROP TYPE "public"."enum_payment_refunds_kind";
  DROP TYPE "public"."enum_payment_refunds_amount_unit";
  DROP TYPE "public"."enum_payment_refunds_base_amount_unit";
  DROP TYPE "public"."enum_shipping_methods_provinces";
  DROP TYPE "public"."enum_shipping_methods_provider";
  DROP TYPE "public"."enum_shipping_methods_payment_mode";
  DROP TYPE "public"."enum_shipping_methods_available_in";
  DROP TYPE "public"."enum_sms_providers_type";
  DROP TYPE "public"."enum_payment_methods_mode";
  DROP TYPE "public"."enum_payment_methods_type";
  DROP TYPE "public"."enum_payment_methods_min_amount_unit";
  DROP TYPE "public"."enum_payment_methods_max_amount_unit";
  DROP TYPE "public"."enum_staff_role";
  DROP TYPE "public"."enum_staff_status";
  DROP TYPE "public"."enum_service_accounts_scopes";
  DROP TYPE "public"."enum_notifications_type";
  DROP TYPE "public"."enum_notifications_route_key";
  DROP TYPE "public"."enum_sms_messages_status";
  DROP TYPE "public"."enum_sms_messages_mode";
  DROP TYPE "public"."enum_payment_verifications_outcome";
  DROP TYPE "public"."enum_payment_verifications_verified_amount_unit";
  DROP TYPE "public"."enum_payment_tasks_status";
  DROP TYPE "public"."enum_payment_tasks_kind";
  DROP TYPE "public"."enum_payment_events_name";
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  DROP TYPE "public"."enum_payload_jobs_log_state";
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  DROP TYPE "public"."enum_home_page_sections_key";
  DROP TYPE "public"."enum_home_page_sections_variant";
  DROP TYPE "public"."enum_home_page_hero_variant";
  DROP TYPE "public"."enum_home_page_status";
  DROP TYPE "public"."enum__home_page_v_version_sections_key";
  DROP TYPE "public"."enum__home_page_v_version_sections_variant";
  DROP TYPE "public"."enum__home_page_v_version_hero_variant";
  DROP TYPE "public"."enum__home_page_v_version_status";
  DROP TYPE "public"."enum_contact_channels_channels_placements";
  DROP TYPE "public"."enum_contact_channels_channels_kind";
  DROP TYPE "public"."enum_commerce_policy_returns_accepted_reasons";
  DROP TYPE "public"."enum_commerce_policy_cancellation_customer_cancel_until";
  DROP TYPE "public"."enum_commerce_policy_returns_window_starts_at";
  DROP TYPE "public"."enum_custom_order_settings_allowed_file_extensions";`)
  await db.execute(sql`
  DROP SEQUENCE IF EXISTS "commerce_order_number_seq";
  DROP SEQUENCE IF EXISTS "commerce_custom_order_number_seq";`)
}
