import type { DataSourceOptions } from '@nocobase/data-source-manager';
import { ReadonlySqlDataSource } from './readonly-sql-data-source';
export declare function toDatabaseOptions(options?: DataSourceOptions): import("@nocobase/database").IDatabaseOptions;
export declare class ReadonlyMysqlDataSource extends ReadonlySqlDataSource {
    protected get sourceLabel(): string;
    protected get sourceType(): string;
    protected get defaultPort(): number;
    static testConnection(options?: DataSourceOptions): Promise<boolean>;
}
