import { SchemaComponent } from '@nocobase/client';
import React from 'react';

export function DataSourceSettingsForm({ defaultPort = 3306 }: { defaultPort?: number } = {}) {
  return (
    <SchemaComponent
      schema={{
        type: 'object',
        properties: {
          displayName: {
            type: 'string',
            title: '{{t("Data source display name")}}',
            required: true,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
          },
          key: {
            type: 'string',
            title: '{{t("Data source name")}}',
            required: true,
            'x-decorator': 'FormItem',
            'x-component': 'Input',
            'x-validator': 'uid',
          },
          options: {
            type: 'object',
            properties: {
              host: {
                type: 'string',
                title: '{{t("Host")}}',
                required: true,
                'x-decorator': 'FormItem',
                'x-component': 'Input',
                default: '127.0.0.1',
              },
              port: {
                type: 'number',
                title: '{{t("Port")}}',
                required: true,
                default: defaultPort,
                'x-decorator': 'FormItem',
                'x-component': 'InputNumber',
              },
              database: {
                type: 'string',
                title: '{{t("Database")}}',
                required: true,
                'x-decorator': 'FormItem',
                'x-component': 'Input',
              },
              username: {
                type: 'string',
                title: '{{t("Username")}}',
                required: true,
                'x-decorator': 'FormItem',
                'x-component': 'Input',
              },
              password: {
                type: 'string',
                title: '{{t("Password")}}',
                'x-decorator': 'FormItem',
                'x-component': 'Password',
              },
              enableSSL: {
                type: 'boolean',
                title: '{{t("Enable SSL")}}',
                default: false,
                'x-decorator': 'FormItem',
                'x-component': 'Checkbox',
              },
              connectTimeout: {
                type: 'number',
                title: '{{t("Connect timeout (ms)")}}',
                default: 30000,
                'x-decorator': 'FormItem',
                'x-component': 'InputNumber',
              },
              addAllCollections: {
                type: 'boolean',
                default: false,
                'x-hidden': true,
              },
              dialect: {
                type: 'string',
                default: 'mysql',
                'x-hidden': true,
              },
            },
          },
        },
      }}
    />
  );
}

export function DorisDataSourceSettingsForm() {
  return <DataSourceSettingsForm defaultPort={9030} />;
}

export default DataSourceSettingsForm;
