import { Sequelize } from '@sequelize/core';
import type { GaussDbConnectionOptions } from './connection-manager.js';
import { GaussDbDialect } from './dialect.js';
import { expect } from 'chai';

describe('GaussDbDialect#parseConnectionUrl', () => {
  const dialect = new Sequelize({ dialect: GaussDbDialect }).dialect;

  it('parses connection URL', () => {
    const options: GaussDbConnectionOptions = dialect.parseConnectionUrl(
      'gaussdb://user:password@localhost:1234/dbname?client_encoding=utf8mb4',
    );

    expect(options).to.deep.eq({
      host: 'localhost',
      port: 1234,
      user: 'user',
      password: 'password',
      database: 'dbname',
      client_encoding: 'utf8mb4',
    });
  });

  it('accepts the postgres:// scheme', () => {
    const options: GaussDbConnectionOptions =
      dialect.parseConnectionUrl('postgres://@localhost');

    expect(options).to.deep.eq({
      host: 'localhost',
    });
  });

  it('accepts the postgresql:// scheme', () => {
    const options: GaussDbConnectionOptions =
      dialect.parseConnectionUrl('postgresql://@localhost');

    expect(options).to.deep.eq({
      host: 'localhost',
    });
  });
});
