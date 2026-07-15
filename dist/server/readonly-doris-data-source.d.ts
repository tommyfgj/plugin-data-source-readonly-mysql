import { type CollectionOptions, type DataSourceOptions } from '@nocobase/data-source-manager';
import type { Database } from '@nocobase/database';
import { DorisIntrospector } from './doris-introspector';
import { ReadonlySqlDataSource } from './readonly-sql-data-source';
export declare class ReadonlyDorisDataSource extends ReadonlySqlDataSource {
    introspector: DorisIntrospector;
    protected get sourceLabel(): string;
    protected get sourceType(): string;
    protected get defaultPort(): number;
    static testConnection(options?: DataSourceOptions): Promise<boolean>;
    createDatabaseIntrospector(db: Database): DorisIntrospector;
    protected applyCollectionOptions(collection: CollectionOptions): CollectionOptions;
}
