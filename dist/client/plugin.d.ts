import { Plugin } from '@nocobase/client';
export declare class PluginDataSourceReadonlyMysqlClient extends Plugin {
    afterAdd(): Promise<void>;
    load(): Promise<void>;
}
export default PluginDataSourceReadonlyMysqlClient;
