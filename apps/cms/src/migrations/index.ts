import * as migration_20261209_181453_baseline from './20261209_181453_baseline';
import * as migration_20261212_151455_contact_channels from './20261212_151455_contact_channels';
import * as migration_20261213_123837_contact_banner_text from './20261213_123837_contact_banner_text';

export const migrations = [
  {
    up: migration_20261209_181453_baseline.up,
    down: migration_20261209_181453_baseline.down,
    name: '20261209_181453_baseline',
  },
  {
    up: migration_20261212_151455_contact_channels.up,
    down: migration_20261212_151455_contact_channels.down,
    name: '20261212_151455_contact_channels',
  },
  {
    up: migration_20261213_123837_contact_banner_text.up,
    down: migration_20261213_123837_contact_banner_text.down,
    name: '20261213_123837_contact_banner_text'
  },
];
