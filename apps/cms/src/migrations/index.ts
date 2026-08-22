import * as migration_20260727_144727_commerce_baseline from './20260727_144727_commerce_baseline';
import * as migration_20260822_153941_commerce_hardening from './20260822_153941_commerce_hardening';

export const migrations = [
  {
    up: migration_20260727_144727_commerce_baseline.up,
    down: migration_20260727_144727_commerce_baseline.down,
    name: '20260727_144727_commerce_baseline',
  },
  {
    up: migration_20260822_153941_commerce_hardening.up,
    down: migration_20260822_153941_commerce_hardening.down,
    name: '20260822_153941_commerce_hardening'
  },
];
