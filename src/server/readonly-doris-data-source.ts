import { type CollectionOptions, type DataSourceOptions } from '@nocobase/data-source-manager';
import type { Database } from '@nocobase/database';
import { DorisIntrospector } from './doris-introspector';
import { ReadonlySqlDataSource, testSqlConnection } from './readonly-sql-data-source';

export class ReadonlyDorisDataSource extends ReadonlySqlDataSource {
  declare introspector: DorisIntrospector;

  protected get sourceLabel() {
    return 'Doris';
  }

  protected get sourceType() {
    return 'readonly-doris';
  }

  protected get defaultPort() {
    return 9030;
  }

  static async testConnection(options: DataSourceOptions = {}) {
    return testSqlConnection(options, 9030);
  }

  createDatabaseIntrospector(db: Database) {
    return new DorisIntrospector({ db });
  }

  protected applyCollectionOptions(collection: CollectionOptions): CollectionOptions {
    const result = super.applyCollectionOptions(collection);
    const keyInfo = this.introspector.peekDorisKeyInfo({
      tableName: collection.tableName,
      schema: collection.schema,
    });
    result.readonlyDorisCompatibility = {
      ...result.readonlyCompatibility,
      keyModel: keyInfo?.model || 'UNKNOWN',
      keyColumns: keyInfo?.columns || [],
    };
    return result;
  }
}
