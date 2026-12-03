import * as migration_20260924_085351_baseline from './20260924_085351_baseline';
import * as migration_20261003_120000_order_sequence from './20261003_120000_order_sequence';
import * as migration_20261203_235700_staff_reset_password_requested_at from './20261203_235700_staff_reset_password_requested_at';
import * as migration_20261203_235755_remove_cache_invalidate_events from './20261203_235755_remove_cache_invalidate_events';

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
    name: '20261203_235755_remove_cache_invalidate_events'
  },
];
