import type { PickByType } from '@sequelize/utils';
import { getSynchronizedTypeKeys } from '@sequelize/utils';
import type { GaussDbConnectionOptions } from '../connection-manager.js';

type StringConnectionOptions = PickByType<GaussDbConnectionOptions, string>;

const STRING_CONNECTION_OPTION_MAP = {
  application_name: undefined,
  client_encoding: undefined,
  database: undefined,
  host: undefined,
  options: undefined,
  password: undefined,
  user: undefined,
} as const satisfies Record<keyof StringConnectionOptions, undefined>;

export const STRING_CONNECTION_OPTION_NAMES = getSynchronizedTypeKeys<StringConnectionOptions>(
  STRING_CONNECTION_OPTION_MAP,
);

type BooleanConnectionOptions = PickByType<GaussDbConnectionOptions, boolean>;

const BOOLEAN_CONNECTION_OPTION_MAP = {
  binary: undefined,
  keepAlive: undefined,
  ssl: undefined,
  statement_timeout: undefined,
} as const satisfies Record<keyof BooleanConnectionOptions, undefined>;

export const BOOLEAN_CONNECTION_OPTION_NAMES = getSynchronizedTypeKeys<BooleanConnectionOptions>(
  BOOLEAN_CONNECTION_OPTION_MAP,
);

type NumberConnectionOptions = PickByType<GaussDbConnectionOptions, number>;

const NUMBER_CONNECTION_OPTION_MAP = {
  port: undefined,
  statement_timeout: undefined,
  query_timeout: undefined,
  keepAliveInitialDelayMillis: undefined,
  idle_in_transaction_session_timeout: undefined,
  connectionTimeoutMillis: undefined,
  lock_timeout: undefined,
} as const satisfies Record<keyof NumberConnectionOptions, undefined>;

export const NUMBER_CONNECTION_OPTION_NAMES = getSynchronizedTypeKeys<NumberConnectionOptions>(
  NUMBER_CONNECTION_OPTION_MAP,
);

export const CONNECTION_OPTION_NAMES = getSynchronizedTypeKeys<GaussDbConnectionOptions>({
  ...STRING_CONNECTION_OPTION_MAP,
  ...BOOLEAN_CONNECTION_OPTION_MAP,
  ...NUMBER_CONNECTION_OPTION_MAP,
  stream: undefined,
});
