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
var compatibility_exports = {};
__export(compatibility_exports, {
  READONLY_UNAVAILABLE_ACTIONS: () => READONLY_UNAVAILABLE_ACTIONS,
  applyReadonlyMysqlOptions: () => applyReadonlyMysqlOptions,
  applyReadonlyOptions: () => applyReadonlyOptions,
  classifyCompatibility: () => classifyCompatibility
});
module.exports = __toCommonJS(compatibility_exports);
const READONLY_UNAVAILABLE_ACTIONS = [
  "create",
  "update",
  "destroy",
  "importXlsx",
  "destroyMany",
  "updateMany"
];
function classifyCompatibility(fields = []) {
  const primaryKeys = fields.filter((field) => field.primaryKey).map((field) => field.name);
  if (primaryKeys.length === 1) {
    return { kind: "single-primary-key", filterTargetKey: primaryKeys[0], safeForRecordLookup: true };
  }
  if (primaryKeys.length > 1) {
    return { kind: "composite-primary-key", filterTargetKey: primaryKeys, safeForRecordLookup: true };
  }
  const uniqueKeys = fields.filter((field) => field.unique).map((field) => field.name);
  if (uniqueKeys.length) {
    return { kind: "unique-key", filterTargetKey: uniqueKeys[0], safeForRecordLookup: true };
  }
  return {
    kind: "keyless",
    safeForRecordLookup: false,
    message: "No primary or unique key was found; list queries are available but record lookup is unsafe."
  };
}
function applyReadonlyOptions(collection, sourceType) {
  const compatibility = classifyCompatibility(collection.fields || []);
  const result = {
    ...collection,
    introspected: true,
    isDBInstance: true,
    unavailableActions: [...READONLY_UNAVAILABLE_ACTIONS],
    readonlyCompatibility: compatibility
  };
  if (sourceType === "readonly-mysql") {
    result.readonlyMysqlCompatibility = compatibility;
  }
  if (compatibility.filterTargetKey) {
    result.filterTargetKey = compatibility.filterTargetKey;
  } else {
    delete result.filterTargetKey;
  }
  return result;
}
function applyReadonlyMysqlOptions(collection) {
  return applyReadonlyOptions(collection, "readonly-mysql");
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  READONLY_UNAVAILABLE_ACTIONS,
  applyReadonlyMysqlOptions,
  applyReadonlyOptions,
  classifyCompatibility
});
