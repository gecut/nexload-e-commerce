import * as migration_20260823_162154_commerce_baseline from './20260823_162154_commerce_baseline';

export const migrations = [
  {
    up: migration_20260823_162154_commerce_baseline.up,
    down: migration_20260823_162154_commerce_baseline.down,
    name: '20260823_162154_commerce_baseline'
  },
];
