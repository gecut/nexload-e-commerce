import * as migration_20260727_144727_commerce_baseline from './20260727_144727_commerce_baseline';

export const migrations = [
  {
    up: migration_20260727_144727_commerce_baseline.up,
    down: migration_20260727_144727_commerce_baseline.down,
    name: '20260727_144727_commerce_baseline'
  },
];
