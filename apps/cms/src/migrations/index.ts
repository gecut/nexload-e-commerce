import * as migration_20260727_144727_commerce_baseline from './20260727_144727_commerce_baseline';
import * as migration_20260822_153941_commerce_hardening from './20260822_153941_commerce_hardening';
import * as migration_20260822_164423_tier_pricing from './20260822_164423_tier_pricing';
import * as migration_20260822_180000_discount_eligibility from './20260822_180000_discount_eligibility';
import * as migration_20260823_210000_order_pricing_snapshot_enforcement from './20260823-210000-order-pricing-snapshot-enforcement';
import * as migration_20260823_090000_notifications from './20260823_090000_notifications';
import * as migration_20260823_132641_article_content from './20260823_132641_article_content';
import * as migration_20260823_180000_verified_reviews from './20260823_180000_verified_reviews';

export const migrations = [
  {
    up: migration_20260727_144727_commerce_baseline.up,
    down: migration_20260727_144727_commerce_baseline.down,
    name: '20260727_144727_commerce_baseline',
  },
  {
    up: migration_20260822_153941_commerce_hardening.up,
    down: migration_20260822_153941_commerce_hardening.down,
    name: '20260822_153941_commerce_hardening',
  },
  {
    up: migration_20260822_164423_tier_pricing.up,
    down: migration_20260822_164423_tier_pricing.down,
    name: '20260822_164423_tier_pricing',
  },
  {
    up: migration_20260822_180000_discount_eligibility.up,
    down: migration_20260822_180000_discount_eligibility.down,
    name: '20260822_180000_discount_eligibility',
  },
  {
    up: migration_20260823_090000_notifications.up,
    down: migration_20260823_090000_notifications.down,
    name: '20260823_090000_notifications',
  },
  {
    up: migration_20260823_132641_article_content.up,
    down: migration_20260823_132641_article_content.down,
    name: '20260823_132641_article_content'
  },
  {
    up: migration_20260823_180000_verified_reviews.up,
    down: migration_20260823_180000_verified_reviews.down,
    name: '20260823_180000_verified_reviews'
  },
  {
    up: migration_20260823_210000_order_pricing_snapshot_enforcement.up,
    down: migration_20260823_210000_order_pricing_snapshot_enforcement.down,
    name: '20260823-210000-order-pricing-snapshot-enforcement'
  },
];
