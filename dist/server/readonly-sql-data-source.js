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
var readonly_sql_data_source_exports = {};
__export(readonly_sql_data_source_exports, {
  ReadonlySqlDataSource: () => ReadonlySqlDataSource,
  testSqlConnection: () => testSqlConnection,
  toDatabaseOptions: () => toDatabaseOptions
});
module.exports = __toCommonJS(readonly_sql_data_source_exports);
var import_data_source_manager = require("@nocobase/data-source-manager");
var import_database = require("@nocobase/database");
var import_compatibility = require("./compatibility");
const MAX_TABLES = 500;
const READ_ACTIONS = /* @__PURE__ */ new Set(["list", "get", "query"]);
function toDatabaseOptions(options = {}, defaultPort = 3306) {
  var _a, _b, _c, _d;
  const ssl = options.ssl || options.enableSSL ? { rejectUnauthorized: options.sslRejectUnauthorized !== false } : void 0;
  return {
    dialect: "mysql",
    host: options.host,
    port: Number(options.port || defaultPort),
    database: options.database,
    username: options.username,
    password: options.password,
    timezone: options.timezone,
    pool: {
      max: Number(((_a = options.pool) == null ? void 0 : _a.max) ?? 10),
      min: Number(((_b = options.pool) == null ? void 0 : _b.min) ?? 0),
      acquire: Number(((_c = options.pool) == null ? void 0 : _c.acquire) ?? options.connectTimeout ?? 3e4),
      idle: Number(((_d = options.pool) == null ? void 0 : _d.idle) ?? 1e4)
    },
    dialectOptions: {
      ...options.dialectOptions || {},
      ...options.connectTimeout ? { connectTimeout: Number(options.connectTimeout) } : {},
      ...ssl ? { ssl } : {}
    }
  };
}
async function testSqlConnection(options, defaultPort) {
  const db = new import_database.Database(toDatabaseOptions(options, defaultPort));
  try {
    await db.sequelize.authenticate();
    return true;
  } finally {
    await db.close();
  }
}
class ReadonlySqlDataSource extends import_data_source_manager.SequelizeDataSource {
  init(options = {}) {
    const database = options.databaseInstance instanceof import_database.Database ? options.databaseInstance : void 0;
    super.init({
      ...options,
      collectionManager: database ? { database } : toDatabaseOptions(options, this.defaultPort)
    });
    this.collectionManager.removeCollection = (name) => this.collectionManager.db.removeCollection(name);
    this.resourceManager.use(
      async (ctx, next) => {
        var _a;
        const actionName = (_a = ctx.action) == null ? void 0 : _a.actionName;
        if (!READ_ACTIONS.has(actionName)) {
          ctx.throw(
            403,
            `Action "${actionName || "unknown"}" is not allowed on a read-only ${this.sourceLabel} data source`
          );
        }
        await next();
      },
      { tag: this.sourceType, before: "acl" }
    );
  }
  applyCollectionOptions(collection) {
    return (0, import_compatibility.applyReadonlyOptions)(collection, this.sourceType);
  }
  async introspect(tableName) {
    const collection = await this.introspector.getCollection({ tableInfo: { tableName } });
    return this.applyCollectionOptions(collection);
  }
  register(collection) {
    if (!this.collectionManager.hasCollection(collection.name)) {
      this.collectionManager.defineCollection(collection);
    }
  }
  async load(options = {}) {
    var _a;
    await this.collectionManager.db.sequelize.authenticate();
    const collections = Object.values(options.localData || {}).slice(0, MAX_TABLES);
    this.emitLoadingProgress({ total: collections.length, loaded: 0 });
    let loaded = 0;
    for (const localCollection of collections) {
      const tableName = localCollection.tableName || localCollection.name;
      try {
        const fresh = await this.introspect(tableName);
        const merged = this.mergeWithLoadedCollections([fresh], {
          [fresh.name]: localCollection
        })[0];
        this.register(merged);
      } catch (error) {
        (_a = this.logger) == null ? void 0 : _a.warn(`Skipping ${this.sourceLabel} table "${tableName}" because introspection failed`, { error });
      } finally {
        loaded += 1;
        this.emitLoadingProgress({ total: collections.length, loaded });
      }
    }
  }
  async readTables() {
    const tables = (await this.introspector.getTables()).slice(0, MAX_TABLES);
    const loadedTables = new Set(
      this.collectionManager.getCollections().map((collection) => collection.options.tableName || collection.name)
    );
    const result = [];
    for (const name of tables) {
      if (loadedTables.has(name)) {
        continue;
      }
      try {
        const collection = await this.introspect(name);
        result.push({ name, collectionName: collection.name, compatibility: collection.readonlyCompatibility });
      } catch (error) {
        result.push({
          name,
          compatibility: { kind: "unavailable", safeForRecordLookup: false },
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }
    return result;
  }
  async syncFieldsFromDatabase(ctx, collectionNames) {
    const selectedNames = (collectionNames == null ? void 0 : collectionNames.length) ? new Set(collectionNames) : null;
    const collections = this.collectionManager.getCollections().filter((collection) => !selectedNames || selectedNames.has(collection.name));
    for (const current of collections) {
      const fresh = await this.introspect(current.options.tableName || current.name);
      const currentFields = [...current.fields.values()].map((field) => field.options);
      const merged = this.mergeWithLoadedCollections([fresh], {
        [fresh.name]: {
          ...current.options,
          name: current.name,
          fields: currentFields
        }
      })[0];
      const freshFieldNames = new Set(merged.fields.map((field) => field.name));
      for (const field of [...current.fields.values()]) {
        if (!freshFieldNames.has(field.name)) {
          current.removeField(field.name);
        }
      }
      this.collectionManager.extendCollection(merged);
      await ctx.db.getRepository("dataSourcesCollections").update({
        filter: {
          dataSourceKey: this.name,
          name: current.name
        },
        values: merged,
        updateAssociationValues: ["fields"],
        context: ctx
      });
    }
  }
  async loadTables(ctx, tables = []) {
    var _a;
    for (const tableName of tables.slice(0, MAX_TABLES)) {
      try {
        const collection = await this.introspect(tableName);
        if (this.collectionManager.hasCollection(collection.name)) {
          continue;
        }
        this.register(collection);
        await ctx.db.getRepository("dataSourcesCollections").create({
          values: {
            ...collection,
            dataSourceKey: this.name
          },
          updateAssociationValues: ["fields"],
          context: ctx
        });
      } catch (error) {
        (_a = this.logger) == null ? void 0 : _a.warn(`Skipping ${this.sourceLabel} table "${tableName}" because introspection failed`, { error });
      }
    }
  }
  publicOptions() {
    const { host, port, database, username, timezone, pool, dialectOptions, enableSSL, connectTimeout } = this.options;
    return {
      dialect: "mysql",
      addAllCollections: false,
      host,
      port,
      database,
      username,
      timezone,
      pool,
      dialectOptions: dialectOptions ? { ...dialectOptions, password: void 0 } : void 0,
      enableSSL,
      connectTimeout
    };
  }
  async cleanCache() {
    for (const collection of [...this.collectionManager.db.collections.values()]) {
      if (collection.options.introspected) {
        this.collectionManager.db.removeCollection(collection.name);
      }
    }
  }
  async close() {
    if (!(this.options.databaseInstance instanceof import_database.Database)) {
      await this.collectionManager.db.close();
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ReadonlySqlDataSource,
  testSqlConnection,
  toDatabaseOptions
});
