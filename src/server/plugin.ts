import type { Context, Next } from '@nocobase/actions';
import { Plugin } from '@nocobase/server';
import { ReadonlyDorisDataSource } from './readonly-doris-data-source';
import { ReadonlyMysqlDataSource } from './readonly-mysql-data-source';
import { ReadonlySqlDataSource } from './readonly-sql-data-source';

export class PluginDataSourceReadonlyMysqlServer extends Plugin {
  async beforeLoad() {
    this.app.dataSourceManager.registerDataSourceType('readonly-mysql', ReadonlyMysqlDataSource);
    this.app.dataSourceManager.registerDataSourceType('readonly-doris', ReadonlyDorisDataSource);
    const actionName = 'dataSources:syncFields';
    const unloadActionName = 'dataSources:unloadTables';
    const syncFields = async (ctx: Context, next: Next) => {
      const { dataSourceKey, collections } = ctx.action.params.values || {};
      const dataSource = ctx.app.dataSourceManager.dataSources.get(dataSourceKey);
      if (!(dataSource instanceof ReadonlySqlDataSource)) {
        ctx.throw(400, `dataSource ${dataSourceKey} does not support read-only SQL field synchronization`);
      }
      await dataSource.syncFieldsFromDatabase(ctx, collections);
      await next();
    };
    this.app.resourceManager.registerActionHandler(actionName, syncFields);
    const unloadTables = async (ctx: Context, next: Next) => {
      const { dataSourceKey, tables = [] } = ctx.action.params.values || {};
      const dataSource = ctx.app.dataSourceManager.dataSources.get(dataSourceKey);
      if (!(dataSource instanceof ReadonlySqlDataSource)) {
        ctx.throw(400, `dataSource ${dataSourceKey} does not support read-only SQL table unloading`);
      }
      await ctx.db.getRepository('dataSourcesCollections').destroy({
        filter: {
          dataSourceKey,
          name: tables,
        },
        context: ctx,
      });
      for (const table of tables) {
        dataSource.collectionManager.removeCollection(table);
      }
      ctx.body = { success: true };
      await next();
    };
    this.app.resourceManager.registerActionHandler(unloadActionName, unloadTables);
    this.app.on('afterLoad', () => {
      const resource = this.app.resourceManager.getResource('dataSources');
      if (!resource.actions.has(actionName)) {
        resource.addAction(actionName, syncFields);
      }
      if (!resource.actions.has(unloadActionName)) {
        resource.addAction(unloadActionName, unloadTables);
      }
      const refreshActionName = 'dataSources:refresh';
      const originalRefresh = resource.actions.get(refreshActionName);
      if (originalRefresh && !(originalRefresh as any).readonlySqlRefresh) {
        resource.actions.delete(refreshActionName);
        resource.addAction(refreshActionName, async (ctx: Context, next: Next) => {
          const { filterByTk } = ctx.action.params;
          const dataSource = ctx.app.dataSourceManager.dataSources.get(filterByTk);
          if (!(dataSource instanceof ReadonlySqlDataSource)) {
            await (originalRefresh as any).handler(ctx, next);
            return;
          }
          const model = await ctx.db.getRepository('dataSources').findOne({
            filter: { key: filterByTk },
          });
          await model.loadIntoApplication({
            app: ctx.app,
            refresh: true,
            reuseDB: true,
          });
          const manager = ctx.app.pm.get('data-source-manager');
          ctx.body = { status: manager.dataSourceStatus[filterByTk] };
          await next();
        });
        (resource.actions.get(refreshActionName) as any).readonlySqlRefresh = true;
      }
    });
  }
}

export default PluginDataSourceReadonlyMysqlServer;
