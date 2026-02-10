import type { Sequelize } from '@sequelize/core';
import { AbstractDialect } from '@sequelize/core';
import type {
  BindCollector,
  DialectSupports,
} from '@sequelize/core/_non-semver-use-at-your-own-risk_/abstract-dialect/dialect.js';
import { parseCommonConnectionUrlOptions } from '@sequelize/core/_non-semver-use-at-your-own-risk_/utils/connection-options.js';
import { createSpecifiedOrderedBindCollector } from '@sequelize/core/_non-semver-use-at-your-own-risk_/utils/sql.js';
import { getSynchronizedTypeKeys } from '@sequelize/utils';
import {
  BOOLEAN_CONNECTION_OPTION_NAMES,
  CONNECTION_OPTION_NAMES,
  NUMBER_CONNECTION_OPTION_NAMES,
  STRING_CONNECTION_OPTION_NAMES,
} from './_internal/connection-options.js';
import { registerGaussDbDbDataTypeParsers } from './_internal/data-types-db.js';
import * as DataTypes from './_internal/data-types-overrides.js';
import type { GaussDbConnectionOptions, PgModule } from './connection-manager.js';
import { GaussDbConnectionManager } from './connection-manager.js';
import { GaussDbQueryGenerator } from './query-generator.js';
import { GaussDbQueryInterface } from './query-interface.js';
import { GaussDbQuery } from './query.js';

export interface GaussDbDialectOptions {
  /**
   * Defines whether the native library shall be used or not.
   * If true, you need to have `pg-native` installed.
   *
   * @default false
   */
  native?: boolean;

  /**
   * The pg library to use.
   * If not provided, the pg npm library will be used.
   * Must be compatible with the pg npm library API.
   *
   * Using this option should only be considered as a last resort,
   * as the Sequelize team cannot guarantee its compatibility.
   */
  pgModule?: PgModule;

  /**
   * The GaussDB `standard_conforming_strings` session parameter.
   * Set to `false` to not set the option.
   * WARNING: Setting this to false may expose vulnerabilities and is not recommended!
   *
   * @default true
   */
  standardConformingStrings?: boolean;

  /**
   * The GaussDB `client_min_messages` session parameter.
   * Set explicitly to `false` to not override the database's default.
   *
   * @default 'warning'
   */
  clientMinMessages?: string | boolean;
}

const DIALECT_OPTION_NAMES = getSynchronizedTypeKeys<GaussDbDialectOptions>({
  clientMinMessages: undefined,
  native: undefined,
  pgModule: undefined,
  standardConformingStrings: undefined,
});

export class GaussDbDialect extends AbstractDialect<
  GaussDbDialectOptions,
  GaussDbConnectionOptions
> {
  static readonly supports: DialectSupports = AbstractDialect.extendSupport({
    'DEFAULT VALUES': true,
    EXCEPTION: false,
    'ON DUPLICATE KEY': true,
    'ORDER NULLS': true,
    returnValues: 'returning',
    bulkDefault: true,
    schemas: true,
    multiDatabases: true,
    lock: true,
    lockOf: true,
    lockKey: true,
    lockOuterJoinFailure: true,
    skipLocked: true,
    forShare: 'FOR SHARE',
    constraints: {
      deferrable: true,
      removeOptions: { cascade: true, ifExists: true },
    },
    index: {
      concurrently: true,
      using: 2,
      where: true,
      functionBased: true,
      operator: true,
      include: false,
    },
    inserts: {
      onConflictDoNothing: ' ON DUPLICATE KEY UPDATE NOTHING',
      updateOnDuplicate: ' ON DUPLICATE KEY UPDATE',
      conflictFields: false,
      onConflictWhere: false,
    },
    dataTypes: {
      ARRAY: true,
      RANGE: true,
      GEOMETRY: false,
      GEOGRAPHY: false,
      JSON: true,
      JSONB: true,
      HSTORE: true,
      TSVECTOR: true,
      CITEXT: false,
      DATETIME: { infinity: true },
      DATEONLY: { infinity: true },
      FLOAT: { NaN: true, infinity: true },
      REAL: { NaN: true, infinity: true },
      DOUBLE: { NaN: true, infinity: true },
      DECIMAL: { unconstrained: true, NaN: true, infinity: true },
      CIDR: true,
      MACADDR: true,
      MACADDR8: true,
      INET: true,
    },
    jsonOperations: true,
    jsonExtraction: {
      unquoted: true,
      quoted: true,
    },
    REGEXP: true,
    IREGEXP: true,
    searchPath: true,
    escapeStringConstants: true,
    globalTimeZoneConfig: true,
    uuidV1Generation: true,
    uuidV4Generation: true,
    dropTable: {
      cascade: true,
    },
    truncate: {
      cascade: true,
      restartIdentity: false,
    },
    removeColumn: {
      cascade: true,
      ifExists: true,
    },
    renameTable: {
      changeSchemaAndTable: false,
    },
    createSchema: {
      authorization: true,
      ifNotExists: true,
    },
    dropSchema: {
      cascade: true,
      ifExists: true,
    },
    startTransaction: {
      readOnly: true,
    },
    delete: {
      limit: false,
    },
  });

  readonly connectionManager: GaussDbConnectionManager;
  readonly queryGenerator: GaussDbQueryGenerator;
  readonly queryInterface: GaussDbQueryInterface;
  readonly Query = GaussDbQuery;

  constructor(sequelize: Sequelize, options: GaussDbDialectOptions) {
    super({
      sequelize,
      dataTypeOverrides: DataTypes,
      options,
      name: 'gaussdb',
      minimumDatabaseVersion: '2.0.0',
      identifierDelimiter: '"',
      dataTypesDocumentationUrl:
        'https://docs.opengauss.org/en/docs/latest/docs/SQLReference/data-types.html',
    });

    this.connectionManager = new GaussDbConnectionManager(this);
    this.queryGenerator = new GaussDbQueryGenerator(this);
    this.queryInterface = new GaussDbQueryInterface(this);

    registerGaussDbDbDataTypeParsers(this);
  }

  createBindCollector(): BindCollector {
    return createSpecifiedOrderedBindCollector();
  }

  escapeBuffer(buffer: Buffer): string {
    const hex = buffer.toString('hex');

    // bytea hex format http://www.postgresql.org/docs/current/static/datatype-binary.html
    return `'\\x${hex}'`;
  }

  escapeString(value: string): string {
    // http://www.postgresql.org/docs/8.2/static/sql-syntax-lexical.html#SQL-SYNTAX-STRINGS
    // http://stackoverflow.com/q/603572/130598
    value = value
      .replaceAll("'", "''")
      // null character is not allowed in Postgres/GaussDB
      .replaceAll('\0', '\\0');

    return `'${value}'`;
  }

  canBackslashEscape() {
    // GaussDB can use \ to escape if one of these is true:
    // - standard_conforming_strings is off
    // - the string is prefixed with E (out of scope for this method)
    return this.options.standardConformingStrings === false;
  }

  getDefaultSchema() {
    return 'public';
  }

  parseConnectionUrl(url: string): GaussDbConnectionOptions {
    return parseCommonConnectionUrlOptions<GaussDbConnectionOptions>({
      url,
      allowedProtocols: ['gaussdb', 'postgres', 'postgresql'],
      hostname: 'host',
      port: 'port',
      pathname: 'database',
      username: 'user',
      password: 'password',
      stringSearchParams: STRING_CONNECTION_OPTION_NAMES,
      booleanSearchParams: BOOLEAN_CONNECTION_OPTION_NAMES,
      numberSearchParams: NUMBER_CONNECTION_OPTION_NAMES,
    });
  }

  static getSupportedOptions() {
    return DIALECT_OPTION_NAMES;
  }

  static getSupportedConnectionOptions() {
    return CONNECTION_OPTION_NAMES;
  }
}
