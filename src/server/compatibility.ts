import type { CollectionOptions, FieldOptions } from '@nocobase/data-source-manager';

export type ReadonlyCompatibilityKind = 'single-primary-key' | 'composite-primary-key' | 'unique-key' | 'keyless';

export interface ReadonlyCompatibility {
  kind: ReadonlyCompatibilityKind;
  filterTargetKey?: string | string[];
  safeForRecordLookup: boolean;
  message?: string;
}

export const READONLY_UNAVAILABLE_ACTIONS = [
  'create',
  'update',
  'destroy',
  'importXlsx',
  'destroyMany',
  'updateMany',
] as const;

export function classifyCompatibility(fields: FieldOptions[] = []): ReadonlyCompatibility {
  const primaryKeys = fields.filter((field) => field.primaryKey).map((field) => field.name);
  if (primaryKeys.length === 1) {
    return { kind: 'single-primary-key', filterTargetKey: primaryKeys[0], safeForRecordLookup: true };
  }
  if (primaryKeys.length > 1) {
    return { kind: 'composite-primary-key', filterTargetKey: primaryKeys, safeForRecordLookup: true };
  }

  const uniqueKeys = fields.filter((field) => field.unique).map((field) => field.name);
  if (uniqueKeys.length) {
    return { kind: 'unique-key', filterTargetKey: uniqueKeys[0], safeForRecordLookup: true };
  }

  return {
    kind: 'keyless',
    safeForRecordLookup: false,
    message: 'No primary or unique key was found; list queries are available but record lookup is unsafe.',
  };
}

export function applyReadonlyOptions(collection: CollectionOptions, sourceType: string): CollectionOptions {
  const compatibility = classifyCompatibility(collection.fields || []);
  const result: CollectionOptions = {
    ...collection,
    introspected: true,
    isDBInstance: true,
    unavailableActions: [...READONLY_UNAVAILABLE_ACTIONS],
    readonlyCompatibility: compatibility,
  };

  if (sourceType === 'readonly-mysql') {
    result.readonlyMysqlCompatibility = compatibility;
  }

  if (compatibility.filterTargetKey) {
    result.filterTargetKey = compatibility.filterTargetKey;
  } else {
    delete result.filterTargetKey;
  }
  return result;
}

export function applyReadonlyMysqlOptions(collection: CollectionOptions): CollectionOptions {
  return applyReadonlyOptions(collection, 'readonly-mysql');
}
