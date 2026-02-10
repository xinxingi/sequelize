import type { TableName } from '@sequelize/core';
import { GaussDbQueryGeneratorTypeScript } from './query-generator-typescript.internal.js';

type PgEnumNameOptions = {
  schema?: boolean;
};

export class GaussDbQueryGenerator extends GaussDbQueryGeneratorTypeScript {
  pgEnumName(tableName: TableName, columnName: string, options?: PgEnumNameOptions): string;
}
