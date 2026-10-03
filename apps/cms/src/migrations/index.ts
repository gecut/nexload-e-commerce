import * as migration_20260924_085351_baseline from './20260924_085351_baseline';
import * as migration_20261003_120000_order_sequence from './20261003_120000_order_sequence';

export const migrations = [
  {
    up: migration_20260924_085351_baseline.up,
    down: migration_20260924_085351_baseline.down,
    name: '20260924_085351_baseline'
  },
  {
    up: migration_20261003_120000_order_sequence.up,
    down: migration_20261003_120000_order_sequence.down,
    name: '20261003_120000_order_sequence'
  },
];
