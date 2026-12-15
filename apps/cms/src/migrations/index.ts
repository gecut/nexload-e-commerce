import * as migration_20261215_144609_baseline from './20261215_144609_baseline';

export const migrations = [
  {
    up: migration_20261215_144609_baseline.up,
    down: migration_20261215_144609_baseline.down,
    name: '20261215_144609_baseline'
  },
];
