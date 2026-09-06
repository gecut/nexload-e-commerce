import * as migration_20260830_104106_commerce_baseline from './20260830_104106_commerce_baseline';
import * as migration_20260831_165928_add_inquiries from './20260831_165928_add_inquiries';

export const migrations = [
  {
    up: migration_20260830_104106_commerce_baseline.up,
    down: migration_20260830_104106_commerce_baseline.down,
    name: '20260830_104106_commerce_baseline',
  },
  {
    up: migration_20260831_165928_add_inquiries.up,
    down: migration_20260831_165928_add_inquiries.down,
    name: '20260831_165928_add_inquiries'
  },
];
