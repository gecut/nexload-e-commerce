import * as migration_20260924_085351_baseline from './20260924_085351_baseline';
import * as migration_20261003_120000_order_sequence from './20261003_120000_order_sequence';
import * as migration_20261203_235700_staff_reset_password_requested_at from './20261203_235700_staff_reset_password_requested_at';
import * as migration_20261203_235755_remove_cache_invalidate_events from './20261203_235755_remove_cache_invalidate_events';
import * as migration_20261204_002651_commerce_policy_and_store_settings from './20261204_002651_commerce_policy_and_store_settings';
import * as migration_20261204_010044_order_core from './20261204_010044_order_core';
import * as migration_20261204_095812_payment_verification from './20261204_095812_payment_verification';
import * as migration_20261204_120822_customer_session_version from './20261204_120822_customer_session_version';
import * as migration_20261204_140907_legal_pages from './20261204_140907_legal_pages';
import * as migration_20261204_162639_refund_lifecycle from './20261204_162639_refund_lifecycle';
import * as migration_20261205_003618_sms_settings from './20261205_003618_sms_settings';
import * as migration_20261205_004913_sms_deliveries from './20261205_004913_sms_deliveries';
import * as migration_20261205_015248_shipping_and_tax from './20261205_015248_shipping_and_tax';
import * as migration_20261205_025704_review_aggregates from './20261205_025704_review_aggregates';
import * as migration_20261206_223501_product_search_key from './20261206_223501_product_search_key';
import * as migration_20261207_190524_product_page_copy from './20261207_190524_product_page_copy';
import * as migration_20261208_122922_custom_order_catalog from './20261208_122922_custom_order_catalog';
import * as migration_20261208_123450_shipping_method_available_in from './20261208_123450_shipping_method_available_in';
import * as migration_20261208_124159_custom_orders from './20261208_124159_custom_orders';
import * as migration_20261208_125145_payment_targets from './20261208_125145_payment_targets';
import * as migration_20261208_132943_custom_order_notifications from './20261208_132943_custom_order_notifications';
import * as migration_20261208_135005_custom_order_expiry_and_file_actor from './20261208_135005_custom_order_expiry_and_file_actor';

export const migrations = [
  {
    up: migration_20260924_085351_baseline.up,
    down: migration_20260924_085351_baseline.down,
    name: '20260924_085351_baseline',
  },
  {
    up: migration_20261003_120000_order_sequence.up,
    down: migration_20261003_120000_order_sequence.down,
    name: '20261003_120000_order_sequence',
  },
  {
    up: migration_20261203_235700_staff_reset_password_requested_at.up,
    down: migration_20261203_235700_staff_reset_password_requested_at.down,
    name: '20261203_235700_staff_reset_password_requested_at',
  },
  {
    up: migration_20261203_235755_remove_cache_invalidate_events.up,
    down: migration_20261203_235755_remove_cache_invalidate_events.down,
    name: '20261203_235755_remove_cache_invalidate_events',
  },
  {
    up: migration_20261204_002651_commerce_policy_and_store_settings.up,
    down: migration_20261204_002651_commerce_policy_and_store_settings.down,
    name: '20261204_002651_commerce_policy_and_store_settings',
  },
  {
    up: migration_20261204_010044_order_core.up,
    down: migration_20261204_010044_order_core.down,
    name: '20261204_010044_order_core',
  },
  {
    up: migration_20261204_095812_payment_verification.up,
    down: migration_20261204_095812_payment_verification.down,
    name: '20261204_095812_payment_verification',
  },
  {
    up: migration_20261204_120822_customer_session_version.up,
    down: migration_20261204_120822_customer_session_version.down,
    name: '20261204_120822_customer_session_version',
  },
  {
    up: migration_20261204_140907_legal_pages.up,
    down: migration_20261204_140907_legal_pages.down,
    name: '20261204_140907_legal_pages',
  },
  {
    up: migration_20261204_162639_refund_lifecycle.up,
    down: migration_20261204_162639_refund_lifecycle.down,
    name: '20261204_162639_refund_lifecycle',
  },
  {
    up: migration_20261205_003618_sms_settings.up,
    down: migration_20261205_003618_sms_settings.down,
    name: '20261205_003618_sms_settings',
  },
  {
    up: migration_20261205_004913_sms_deliveries.up,
    down: migration_20261205_004913_sms_deliveries.down,
    name: '20261205_004913_sms_deliveries',
  },
  {
    up: migration_20261205_015248_shipping_and_tax.up,
    down: migration_20261205_015248_shipping_and_tax.down,
    name: '20261205_015248_shipping_and_tax',
  },
  {
    up: migration_20261205_025704_review_aggregates.up,
    down: migration_20261205_025704_review_aggregates.down,
    name: '20261205_025704_review_aggregates',
  },
  {
    up: migration_20261206_223501_product_search_key.up,
    down: migration_20261206_223501_product_search_key.down,
    name: '20261206_223501_product_search_key',
  },
  {
    up: migration_20261207_190524_product_page_copy.up,
    down: migration_20261207_190524_product_page_copy.down,
    name: '20261207_190524_product_page_copy',
  },
  {
    up: migration_20261208_122922_custom_order_catalog.up,
    down: migration_20261208_122922_custom_order_catalog.down,
    name: '20261208_122922_custom_order_catalog',
  },
  {
    up: migration_20261208_123450_shipping_method_available_in.up,
    down: migration_20261208_123450_shipping_method_available_in.down,
    name: '20261208_123450_shipping_method_available_in',
  },
  {
    up: migration_20261208_124159_custom_orders.up,
    down: migration_20261208_124159_custom_orders.down,
    name: '20261208_124159_custom_orders',
  },
  {
    up: migration_20261208_125145_payment_targets.up,
    down: migration_20261208_125145_payment_targets.down,
    name: '20261208_125145_payment_targets',
  },
  {
    up: migration_20261208_132943_custom_order_notifications.up,
    down: migration_20261208_132943_custom_order_notifications.down,
    name: '20261208_132943_custom_order_notifications',
  },
  {
    up: migration_20261208_135005_custom_order_expiry_and_file_actor.up,
    down: migration_20261208_135005_custom_order_expiry_and_file_actor.down,
    name: '20261208_135005_custom_order_expiry_and_file_actor'
  },
];
