import * as migration_20260924_085351_baseline from './20260924_085351_baseline';

export const migrations = [
  {
    up: migration_20260924_085351_baseline.up,
    down: migration_20260924_085351_baseline.down,
    name: '20260924_085351_baseline'
  },
];
