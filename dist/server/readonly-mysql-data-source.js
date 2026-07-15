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
var readonly_mysql_data_source_exports = {};
__export(readonly_mysql_data_source_exports, {
  ReadonlyMysqlDataSource: () => ReadonlyMysqlDataSource,
  toDatabaseOptions: () => toDatabaseOptions
});
module.exports = __toCommonJS(readonly_mysql_data_source_exports);
var import_readonly_sql_data_source = require("./readonly-sql-data-source");
function toDatabaseOptions(options = {}) {
  return (0, import_readonly_sql_data_source.toDatabaseOptions)(options, 3306);
}
class ReadonlyMysqlDataSource extends import_readonly_sql_data_source.ReadonlySqlDataSource {
  get sourceLabel() {
    return "MySQL";
  }
  get sourceType() {
    return "readonly-mysql";
  }
  get defaultPort() {
    return 3306;
  }
  static async testConnection(options = {}) {
    return (0, import_readonly_sql_data_source.testSqlConnection)(options, 3306);
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ReadonlyMysqlDataSource,
  toDatabaseOptions
});
