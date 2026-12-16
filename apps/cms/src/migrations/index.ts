import * as migration_20261215_144609_baseline from './20261215_144609_baseline';
import * as migration_20261216_184342_search_sync_job from './20261216_184342_search_sync_job';

export const migrations = [
  {
    up: migration_20261215_144609_baseline.up,
    down: migration_20261215_144609_baseline.down,
    name: '20261215_144609_baseline',
  },
  {
    up: migration_20261216_184342_search_sync_job.up,
    down: migration_20261216_184342_search_sync_job.down,
    name: '20261216_184342_search_sync_job'
  },
];
