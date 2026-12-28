import * as migration_20261228_161514_baseline from './20261228_161514_baseline';

export const migrations = [
  {
    up: migration_20261228_161514_baseline.up,
    down: migration_20261228_161514_baseline.down,
    name: '20261228_161514_baseline'
  },
];
