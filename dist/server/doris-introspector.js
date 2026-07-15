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
var doris_introspector_exports = {};
__export(doris_introspector_exports, {
  DorisIntrospector: () => DorisIntrospector
});
module.exports = __toCommonJS(doris_introspector_exports);
var import_data_source_manager = require("@nocobase/data-source-manager");
const DORIS_FIELD_TYPE_MAP = {
  largeint: "bigInt",
  datev2: "dateOnly",
  datetimev2: ["datetimeNoTz", "datetimeTz", "date"],
  decimalv2: "decimal",
  decimalv3: "decimal",
  jsonb: ["json", "text"],
  ipv4: "string",
  ipv6: "string",
  array: "text",
  map: "text",
  struct: "text",
  bitmap: "text",
  hll: "text",
  quantile_state: "text",
  variant: ["json", "text"]
};
function normalizeIdentifier(value) {
  return value.trim().replace(/^["'`]+|["'`]+$/g, "");
}
class DorisIntrospector extends import_data_source_manager.DatabaseIntrospector {
  keyInfoCache = /* @__PURE__ */ new Map();
  getFieldTypeMap() {
    return {
      ...super.getFieldTypeMap(),
      ...DORIS_FIELD_TYPE_MAP
    };
  }
  extractTypeFromDefinition(rawType) {
    const normalized = rawType.trim().toLowerCase();
    const complexType = ["array", "map", "struct"].find((type) => normalized.startsWith(`${type}<`));
    return complexType || super.extractTypeFromDefinition(rawType);
  }
  getSchema(table) {
    return (table == null ? void 0 : table.schema) || this.db.options.database;
  }
  async getTableList() {
    const [rows] = await this.db.sequelize.query(
      `SELECT TABLE_NAME
         FROM information_schema.tables
        WHERE TABLE_SCHEMA = :schema AND TABLE_TYPE <> 'VIEW'
        ORDER BY TABLE_NAME`,
      { replacements: { schema: this.getSchema() } }
    );
    return rows.map((row) => row.TABLE_NAME || row.table_name).filter((name) => Boolean(name));
  }
  async getViewList() {
    const [rows] = await this.db.sequelize.query(
      `SELECT TABLE_NAME
         FROM information_schema.tables
        WHERE TABLE_SCHEMA = :schema AND TABLE_TYPE = 'VIEW'
        ORDER BY TABLE_NAME`,
      { replacements: { schema: this.getSchema() } }
    );
    return rows.map((row) => row.TABLE_NAME || row.table_name).filter((name) => Boolean(name));
  }
  async getDorisKeyInfo(table) {
    const cacheKey = `${this.getSchema(table)}.${table.tableName}`;
    const cached = this.keyInfoCache.get(cacheKey);
    if (cached) {
      return cached;
    }
    let result = { model: "UNKNOWN", columns: [] };
    try {
      const escapedTableName = table.tableName.replace(/`/g, "``");
      const [rows] = await this.db.sequelize.query(`SHOW CREATE TABLE \`${escapedTableName}\``);
      const row = rows[0] || {};
      const createSql = String(row["Create Table"] || row["Create View"] || Object.values(row)[1] || "");
      const match = createSql.match(/\b(UNIQUE|PRIMARY|DUPLICATE|AGGREGATE)\s+KEY\s*\(([^)]+)\)/i);
      if (match) {
        result = {
          model: match[1].toUpperCase(),
          columns: match[2].split(",").map(normalizeIdentifier).filter(Boolean)
        };
      }
    } catch (error) {
      this.db.logger.warn(`Unable to read Doris key model for "${table.tableName}"`, { error });
    }
    this.keyInfoCache.set(cacheKey, result);
    return result;
  }
  peekDorisKeyInfo(table) {
    return this.keyInfoCache.get(`${this.getSchema(table)}.${table.tableName}`);
  }
  async getTableColumnsInfo(table) {
    const [rows] = await this.db.sequelize.query(
      `SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT, EXTRA
         FROM information_schema.columns
        WHERE TABLE_SCHEMA = :schema AND TABLE_NAME = :tableName
        ORDER BY ORDINAL_POSITION`,
      { replacements: { schema: this.getSchema(table), tableName: table.tableName } }
    );
    const keyInfo = await this.getDorisKeyInfo(table);
    const stableKey = keyInfo.model === "UNIQUE" || keyInfo.model === "PRIMARY";
    return Object.fromEntries(
      rows.map((column) => [
        column.COLUMN_NAME,
        {
          type: column.COLUMN_TYPE,
          allowNull: column.IS_NULLABLE === "YES",
          defaultValue: column.COLUMN_DEFAULT,
          comment: column.COLUMN_COMMENT,
          primaryKey: stableKey && keyInfo.columns.includes(column.COLUMN_NAME),
          autoIncrement: String(column.EXTRA || "").toLowerCase().includes("auto_increment")
        }
      ])
    );
  }
  async getTableConstraints(table) {
    const keyInfo = await this.getDorisKeyInfo(table);
    if (!["UNIQUE", "PRIMARY"].includes(keyInfo.model) || !keyInfo.columns.length) {
      return [];
    }
    return [
      {
        name: `${table.tableName}_${keyInfo.model.toLowerCase()}_key`,
        unique: true,
        fields: keyInfo.columns.map((attribute) => ({ attribute }))
      }
    ];
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DorisIntrospector
});
