import { Application, Plugin } from '@nocobase/client-v2';
import type PluginDataSourceManagerClientV2 from '@nocobase/plugin-data-source-manager/client-v2';
import SettingsForm from './SettingsForm';

export class PluginDataSourceReadonlyMysqlClientV2 extends Plugin<any, Application> {
  async load() {
    const manager = (this.app.pm.get('@nocobase/plugin-data-source-manager') ||
      this.app.pm.get('data-source-manager')) as PluginDataSourceManagerClientV2 | undefined;

    const registerType = (type: 'readonly-mysql' | 'readonly-doris', label: string, defaultPort: number) => {
      manager?.registerType(type, {
        label,
        SettingsForm,
        defaultValues: {
          enabled: true,
          options: {
            dialect: 'mysql',
            addAllCollections: false,
            port: defaultPort,
            connectTimeout: 30000,
            pool: { max: 10, min: 0 },
          },
        },
        disableAddFields: true,
        disableConfigureFields: true,
        allowCollectionCreate: false,
        allowCollectionDeletion: true,
        capabilities: { query: true, runSQL: false, syncFromDatabase: true },
        normalizeValues(values) {
          const options = values.options || {};
          return {
            ...values,
            options: {
              ...options,
              dialect: 'mysql',
              addAllCollections: false,
              port: Number(options.port || defaultPort),
              connectTimeout: Number(options.connectTimeout || 30000),
              pool: {
                ...options.pool,
                max: Number(options.pool?.max ?? 10),
                min: Number(options.pool?.min ?? 0),
              },
            },
          };
        },
      });
    };

    registerType('readonly-mysql', this.t('Read-only MySQL'), 3306);
    registerType('readonly-doris', this.t('Read-only Doris'), 9030);
  }
}

export default PluginDataSourceReadonlyMysqlClientV2;
