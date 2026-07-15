import { Plugin } from '@nocobase/client';
import PluginDataSourceManagerClient from '@nocobase/plugin-data-source-manager/client';
import DataSourceSettingsForm, { DorisDataSourceSettingsForm } from './DataSourceSettingsForm';
import models from './models';
import { ReadonlyCollectionActions } from './ReadonlyCollectionActions';
import { ReadonlyDeleteCollection } from './ReadonlyDeleteCollection';

export class PluginDataSourceReadonlyMysqlClient extends Plugin {
  async afterAdd() {
    const manager = (this.app.pm.get('@nocobase/plugin-data-source-manager') ||
      this.app.pm.get('data-source-manager')) as PluginDataSourceManagerClient;
    manager.registerType('readonly-mysql', {
      name: 'readonly-mysql',
      label: '{{t("Read-only MySQL", { ns: "@tommyfgj/plugin-data-source-readonly-mysql" })}}',
      DataSourceSettingsForm,
      disableTestConnection: false,
      allowCollectionCreate: true,
      allowCollectionDeletion: true,
      AddCollection: ReadonlyCollectionActions,
      DeleteCollection: ReadonlyDeleteCollection,
    });
    manager.registerType('readonly-doris', {
      name: 'readonly-doris',
      label: '{{t("Read-only Doris", { ns: "@tommyfgj/plugin-data-source-readonly-mysql" })}}',
      DataSourceSettingsForm: DorisDataSourceSettingsForm,
      disableTestConnection: false,
      allowCollectionCreate: true,
      allowCollectionDeletion: true,
      AddCollection: ReadonlyCollectionActions,
      DeleteCollection: ReadonlyDeleteCollection,
    });
  }

  async load() {
    this.flowEngine.registerModels(models);
  }
}

export default PluginDataSourceReadonlyMysqlClient;
