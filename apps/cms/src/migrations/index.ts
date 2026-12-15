import * as migration_20261209_181453_baseline from './20261209_181453_baseline';
import * as migration_20261212_151455_contact_channels from './20261212_151455_contact_channels';
import * as migration_20261213_123837_contact_banner_text from './20261213_123837_contact_banner_text';
import * as migration_20261213_132941_contact_channel_soroush from './20261213_132941_contact_channel_soroush';
import * as migration_20261213_134817_contact_channel_youtube_x from './20261213_134817_contact_channel_youtube_x';
import * as migration_20261215_121827_sms_sdk from './20261215_121827_sms_sdk';
import * as migration_20261215_125949_sms_settings_credit from './20261215_125949_sms_settings_credit';
import * as migration_20261215_132113_rename_legacy_payment_collections from './20261215_132113_rename_legacy_payment_collections';
import * as migration_20261215_133855_payment_sdk from './20261215_133855_payment_sdk';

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
    name: '20261213_123837_contact_banner_text',
  },
  {
    up: migration_20261213_132941_contact_channel_soroush.up,
    down: migration_20261213_132941_contact_channel_soroush.down,
    name: '20261213_132941_contact_channel_soroush',
  },
  {
    up: migration_20261213_134817_contact_channel_youtube_x.up,
    down: migration_20261213_134817_contact_channel_youtube_x.down,
    name: '20261213_134817_contact_channel_youtube_x',
  },
  {
    up: migration_20261215_121827_sms_sdk.up,
    down: migration_20261215_121827_sms_sdk.down,
    name: '20261215_121827_sms_sdk',
  },
  {
    up: migration_20261215_125949_sms_settings_credit.up,
    down: migration_20261215_125949_sms_settings_credit.down,
    name: '20261215_125949_sms_settings_credit',
  },
  {
    up: migration_20261215_132113_rename_legacy_payment_collections.up,
    down: migration_20261215_132113_rename_legacy_payment_collections.down,
    name: '20261215_132113_rename_legacy_payment_collections',
  },
  {
    up: migration_20261215_133855_payment_sdk.up,
    down: migration_20261215_133855_payment_sdk.down,
    name: '20261215_133855_payment_sdk'
  },
];
