import * as migration_20261219_175716_core from './20261219_175716_core';
import * as migration_20261222_200711_login_attempts from './20261222_200711_login_attempts';

export const migrations = [
  {
    up: migration_20261219_175716_core.up,
    down: migration_20261219_175716_core.down,
    name: '20261219_175716_core',
  },
  {
    up: migration_20261222_200711_login_attempts.up,
    down: migration_20261222_200711_login_attempts.down,
    name: '20261222_200711_login_attempts'
  },
];
