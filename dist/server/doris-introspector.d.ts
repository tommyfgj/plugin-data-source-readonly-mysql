import { DatabaseIntrospector, type tableInfo } from '@nocobase/data-source-manager';
import type { ColumnsDescription } from 'sequelize';
export type DorisKeyModel = 'UNIQUE' | 'PRIMARY' | 'DUPLICATE' | 'AGGREGATE' | 'UNKNOWN';
export interface DorisKeyInfo {
    model: DorisKeyModel;
    columns: string[];
}
export declare class DorisIntrospector extends DatabaseIntrospector {
    private readonly keyInfoCache;
    protected getFieldTypeMap(): {
        largeint: string;
        datev2: string;
        datetimev2: string[];
        decimalv2: string;
        decimalv3: string;
        jsonb: string[];
        ipv4: string;
        ipv6: string;
        array: string;
        map: string;
        struct: string;
        bitmap: string;
        hll: string;
        quantile_state: string;
        variant: string[];
    };
    protected extractTypeFromDefinition(rawType: string): string;
    private getSchema;
    getTableList(): Promise<string[]>;
    getViewList(): Promise<string[]>;
    getDorisKeyInfo(table: tableInfo): Promise<DorisKeyInfo>;
    peekDorisKeyInfo(table: tableInfo): DorisKeyInfo;
    getTableColumnsInfo(table: tableInfo): Promise<ColumnsDescription>;
    getTableConstraints(table: tableInfo): Promise<{
        name: string;
        unique: boolean;
        fields: {
            attribute: string;
        }[];
    }[]>;
}
