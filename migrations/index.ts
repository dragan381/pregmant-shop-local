import * as migration_20261219_175716_core from './20261219_175716_core';

export const migrations = [
  {
    up: migration_20261219_175716_core.up,
    down: migration_20261219_175716_core.down,
    name: '20261219_175716_core'
  },
];
