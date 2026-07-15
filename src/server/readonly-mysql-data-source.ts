import type { DataSourceOptions } from '@nocobase/data-source-manager';
import {
  ReadonlySqlDataSource,
  testSqlConnection,
  toDatabaseOptions as toSharedDatabaseOptions,
} from './readonly-sql-data-source';

export function toDatabaseOptions(options: DataSourceOptions = {}) {
  return toSharedDatabaseOptions(options, 3306);
}

export class ReadonlyMysqlDataSource extends ReadonlySqlDataSource {
  protected get sourceLabel() {
    return 'MySQL';
  }

  protected get sourceType() {
    return 'readonly-mysql';
  }

  protected get defaultPort() {
    return 3306;
  }

  static async testConnection(options: DataSourceOptions = {}) {
    return testSqlConnection(options, 3306);
  }
}
