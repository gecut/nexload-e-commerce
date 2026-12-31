import * as migration_20261231_135942_baseline from './20261231_135942_baseline';

export const migrations = [
  {
    up: migration_20261231_135942_baseline.up,
    down: migration_20261231_135942_baseline.down,
    name: '20261231_135942_baseline'
  },
];
