import type { Context } from '@nocobase/actions';
import { SequelizeDataSource, type CollectionOptions, type DataSourceOptions } from '@nocobase/data-source-manager';
import { type DatabaseOptions } from '@nocobase/database';
export declare function toDatabaseOptions(options?: DataSourceOptions, defaultPort?: number): DatabaseOptions;
export declare function testSqlConnection(options: DataSourceOptions, defaultPort: number): Promise<boolean>;
export declare abstract class ReadonlySqlDataSource extends SequelizeDataSource {
    protected abstract get sourceLabel(): string;
    protected abstract get sourceType(): string;
    protected abstract get defaultPort(): number;
    init(options?: DataSourceOptions): void;
    protected applyCollectionOptions(collection: CollectionOptions): CollectionOptions;
    protected introspect(tableName: string): Promise<CollectionOptions>;
    private register;
    load(options?: {
        localData?: Record<string, CollectionOptions>;
    }): Promise<void>;
    readTables(): Promise<any[]>;
    syncFieldsFromDatabase(ctx: Context, collectionNames?: string[]): Promise<void>;
    loadTables(ctx: Context, tables?: string[]): Promise<void>;
    publicOptions(): {
        dialect: string;
        addAllCollections: boolean;
        host: any;
        port: any;
        database: any;
        username: any;
        timezone: any;
        pool: any;
        dialectOptions: any;
        enableSSL: any;
        connectTimeout: any;
    };
    cleanCache(): Promise<void>;
    close(): Promise<void>;
}
