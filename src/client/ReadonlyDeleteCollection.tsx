import { DeleteOutlined } from '@ant-design/icons';
import { useAPIClient, useCollectionManager_deprecated, useRecord, useResourceActionContext } from '@nocobase/client';
import { App, Button, message } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';

export function ReadonlyDeleteCollection(props: { isBulk?: boolean; children?: React.ReactNode; [key: string]: any }) {
  const { isBulk, children, ...buttonProps } = props;
  const { name: dataSourceKey } = useParams();
  const record = useRecord();
  const api = useAPIClient();
  const { modal } = App.useApp();
  const { t } = useTranslation();
  const { state, setState, refresh } = useResourceActionContext();
  const { refreshCM } = useCollectionManager_deprecated();

  const handleDelete = () => {
    const tables = isBulk ? Object.values(state?.selectedRowKeys || state || {}).flat() : [record.name];
    if (!tables.length) {
      message.warning(t('Please select the records you want to delete'));
      return;
    }
    modal.confirm({
      title: t('Delete collection'),
      content: t('The physical database tables and data will not be deleted.'),
      async onOk() {
        await api.resource('dataSources').unloadTables({
          values: { dataSourceKey, tables },
        });
        setState?.({});
        await refresh?.();
        await refreshCM();
        message.success(t('Deleted successfully'));
      },
    });
  };

  if (isBulk) {
    return (
      <Button icon={<DeleteOutlined />} onClick={handleDelete} {...buttonProps}>
        {children || t('Delete')}
      </Button>
    );
  }

  return (
    <a onClick={handleDelete} {...buttonProps}>
      {children || t('Delete')}
    </a>
  );
}
