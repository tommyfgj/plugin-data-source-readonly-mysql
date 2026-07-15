import type { DataSourceCollectionActionProps } from '@nocobase/plugin-data-source-manager/client-v2';
import React from 'react';
export declare function ReadonlyCollectionActions({ dataSourceKey, onSubmitted }: DataSourceCollectionActionProps): React.JSX.Element;
export declare function ReadonlyDeleteCollectionV2({ dataSourceKey, record, selectedRowKeys, isBulk, children, onSubmitted, }: DataSourceCollectionActionProps): React.JSX.Element;
