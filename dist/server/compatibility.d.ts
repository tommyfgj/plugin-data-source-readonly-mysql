import type { CollectionOptions, FieldOptions } from '@nocobase/data-source-manager';
export type ReadonlyCompatibilityKind = 'single-primary-key' | 'composite-primary-key' | 'unique-key' | 'keyless';
export interface ReadonlyCompatibility {
    kind: ReadonlyCompatibilityKind;
    filterTargetKey?: string | string[];
    safeForRecordLookup: boolean;
    message?: string;
}
export declare const READONLY_UNAVAILABLE_ACTIONS: readonly ["create", "update", "destroy", "importXlsx", "destroyMany", "updateMany"];
export declare function classifyCompatibility(fields?: FieldOptions[]): ReadonlyCompatibility;
export declare function applyReadonlyOptions(collection: CollectionOptions, sourceType: string): CollectionOptions;
export declare function applyReadonlyMysqlOptions(collection: CollectionOptions): CollectionOptions;
