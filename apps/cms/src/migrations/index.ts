import * as migration_20260830_104106_commerce_baseline from './20260830_104106_commerce_baseline';
import * as migration_20260831_165928_add_inquiries from './20260831_165928_add_inquiries';
import * as migration_20260921_210000_add_faq_category from './20260921_210000_add_faq_category';
import * as migration_20260923_125157_add_guest_cart_session from './20260923_125157_add_guest_cart_session';

export const migrations = [
  {
    up: migration_20260830_104106_commerce_baseline.up,
    down: migration_20260830_104106_commerce_baseline.down,
    name: '20260830_104106_commerce_baseline',
  },
  {
    up: migration_20260831_165928_add_inquiries.up,
    down: migration_20260831_165928_add_inquiries.down,
    name: '20260831_165928_add_inquiries',
  },
  {
    up: migration_20260921_210000_add_faq_category.up,
    down: migration_20260921_210000_add_faq_category.down,
    name: '20260921_210000_add_faq_category',
  },
  {
    up: migration_20260923_125157_add_guest_cart_session.up,
    down: migration_20260923_125157_add_guest_cart_session.down,
    name: '20260923_125157_add_guest_cart_session'
  },
];
