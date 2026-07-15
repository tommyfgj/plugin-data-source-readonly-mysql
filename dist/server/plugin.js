/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var plugin_exports = {};
__export(plugin_exports, {
  PluginDataSourceReadonlyMysqlServer: () => PluginDataSourceReadonlyMysqlServer,
  default: () => plugin_default
});
module.exports = __toCommonJS(plugin_exports);
var import_server = require("@nocobase/server");
var import_readonly_doris_data_source = require("./readonly-doris-data-source");
var import_readonly_mysql_data_source = require("./readonly-mysql-data-source");
var import_readonly_sql_data_source = require("./readonly-sql-data-source");
class PluginDataSourceReadonlyMysqlServer extends import_server.Plugin {
  async beforeLoad() {
    this.app.dataSourceManager.registerDataSourceType("readonly-mysql", import_readonly_mysql_data_source.ReadonlyMysqlDataSource);
    this.app.dataSourceManager.registerDataSourceType("readonly-doris", import_readonly_doris_data_source.ReadonlyDorisDataSource);
    const actionName = "dataSources:syncFields";
    const unloadActionName = "dataSources:unloadTables";
    const syncFields = async (ctx, next) => {
      const { dataSourceKey, collections } = ctx.action.params.values || {};
      const dataSource = ctx.app.dataSourceManager.dataSources.get(dataSourceKey);
      if (!(dataSource instanceof import_readonly_sql_data_source.ReadonlySqlDataSource)) {
        ctx.throw(400, `dataSource ${dataSourceKey} does not support read-only SQL field synchronization`);
      }
      await dataSource.syncFieldsFromDatabase(ctx, collections);
      await next();
    };
    this.app.resourceManager.registerActionHandler(actionName, syncFields);
    const unloadTables = async (ctx, next) => {
      const { dataSourceKey, tables = [] } = ctx.action.params.values || {};
      const dataSource = ctx.app.dataSourceManager.dataSources.get(dataSourceKey);
      if (!(dataSource instanceof import_readonly_sql_data_source.ReadonlySqlDataSource)) {
        ctx.throw(400, `dataSource ${dataSourceKey} does not support read-only SQL table unloading`);
      }
      await ctx.db.getRepository("dataSourcesCollections").destroy({
        filter: {
          dataSourceKey,
          name: tables
        },
        context: ctx
      });
      for (const table of tables) {
        dataSource.collectionManager.removeCollection(table);
      }
      ctx.body = { success: true };
      await next();
    };
    this.app.resourceManager.registerActionHandler(unloadActionName, unloadTables);
    this.app.on("afterLoad", () => {
      const resource = this.app.resourceManager.getResource("dataSources");
      if (!resource.actions.has(actionName)) {
        resource.addAction(actionName, syncFields);
      }
      if (!resource.actions.has(unloadActionName)) {
        resource.addAction(unloadActionName, unloadTables);
      }
      const refreshActionName = "dataSources:refresh";
      const originalRefresh = resource.actions.get(refreshActionName);
      if (originalRefresh && !originalRefresh.readonlySqlRefresh) {
        resource.actions.delete(refreshActionName);
        resource.addAction(refreshActionName, async (ctx, next) => {
          const { filterByTk } = ctx.action.params;
          const dataSource = ctx.app.dataSourceManager.dataSources.get(filterByTk);
          if (!(dataSource instanceof import_readonly_sql_data_source.ReadonlySqlDataSource)) {
            await originalRefresh.handler(ctx, next);
            return;
          }
          const model = await ctx.db.getRepository("dataSources").findOne({
            filter: { key: filterByTk }
          });
          await model.loadIntoApplication({
            app: ctx.app,
            refresh: true,
            reuseDB: true
          });
          const manager = ctx.app.pm.get("data-source-manager");
          ctx.body = { status: manager.dataSourceStatus[filterByTk] };
          await next();
        });
        resource.actions.get(refreshActionName).readonlySqlRefresh = true;
      }
    });
  }
}
var plugin_default = PluginDataSourceReadonlyMysqlServer;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  PluginDataSourceReadonlyMysqlServer
});
