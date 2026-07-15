import { DeleteOutlined, DownOutlined, ImportOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import type { DataSourceCollectionActionProps } from '@nocobase/plugin-data-source-manager/client-v2';
import { useFlowContext } from '@nocobase/flow-engine';
import { Button, Dropdown, Modal, Table, message } from 'antd';
import React, { useMemo, useState } from 'react';
import { useT } from './locale';

type TableItem = {
  key: string;
  name: string;
  title: string;
  description?: string;
};

const errorMessage = (error: any) =>
  error?.response?.data?.errors?.[0]?.message || error?.message || 'Operation failed';

export function ReadonlyCollectionActions({ dataSourceKey, onSubmitted }: DataSourceCollectionActionProps) {
  const ctx = useFlowContext();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tables, setTables] = useState<TableItem[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  const columns = useMemo(
    () => [
      { title: t('Table'), dataIndex: 'title' },
      { title: t('Name'), dataIndex: 'name' },
      { title: t('Description'), dataIndex: 'description' },
    ],
    [t],
  );

  const reloadDataSource = async () => {
    await ctx.dataSourceManager.getDataSource(dataSourceKey)?.reload();
    onSubmitted?.();
  };

  const openLoadTables = async () => {
    setOpen(true);
    setLoading(true);
    try {
      const response = await ctx.api.resource('dataSources').readTables({
        values: { dataSourceKey },
      });
      const records = response?.data?.data;
      setTables(
        (Array.isArray(records) ? records : []).map((item: Record<string, string>) => ({
          key: item.name,
          name: item.name,
          title: item.title || item.name,
          description: item.description,
        })),
      );
      setSelectedRowKeys([]);
    } catch (error) {
      message.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const loadTables = async () => {
    if (!selectedRowKeys.length) {
      message.warning(t('Please select at least one table'));
      return;
    }
    setLoading(true);
    try {
      await ctx.api.resource('dataSources').loadTables({
        values: { dataSourceKey, tables: selectedRowKeys },
      });
      setOpen(false);
      message.success(t('Tables loaded successfully'));
      await reloadDataSource();
    } catch (error) {
      message.error(errorMessage(error));
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const syncFields = () => {
    Modal.confirm({
      title: t('Sync field changes from database'),
      content: t('The field metadata of all loaded tables will be refreshed from the external database.'),
      async onOk() {
        await ctx.api.resource('dataSources').syncFields({
          values: { dataSourceKey },
        });
        message.success(t('Fields synchronized successfully'));
        await reloadDataSource();
      },
    });
  };

  return (
    <>
      <Dropdown
        menu={{
          items: [
            { key: 'load', icon: <ImportOutlined />, label: t('Load tables from database') },
            { key: 'sync', icon: <ReloadOutlined />, label: t('Sync field changes from database') },
          ],
          onClick: ({ key }) => (key === 'load' ? openLoadTables() : syncFields()),
        }}
      >
        <Button type="primary" icon={<SyncOutlined />}>
          {t('Sync from database')} <DownOutlined />
        </Button>
      </Dropdown>
      <Modal
        open={open}
        title={t('Load tables from database')}
        width={720}
        okText={t('Load')}
        confirmLoading={loading}
        onOk={loadTables}
        onCancel={() => setOpen(false)}
      >
        <Table<TableItem>
          rowKey="key"
          loading={loading}
          dataSource={tables}
          columns={columns}
          pagination={{ pageSize: 20 }}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
        />
      </Modal>
    </>
  );
}

export function ReadonlyDeleteCollectionV2({
  dataSourceKey,
  record,
  selectedRowKeys = [],
  isBulk,
  children,
  onSubmitted,
}: DataSourceCollectionActionProps) {
  const ctx = useFlowContext();
  const t = useT();
  const tables = isBulk ? selectedRowKeys : record?.name ? [record.name] : [];

  const remove = () => {
    if (!tables.length) {
      message.warning(t('Please select at least one table'));
      return;
    }
    Modal.confirm({
      title: t('Remove tables from NocoBase'),
      content: t('The physical database tables and their data will not be deleted.'),
      async onOk() {
        await ctx.api.resource('dataSources').unloadTables({
          values: { dataSourceKey, tables },
        });
        message.success(t('Tables removed successfully'));
        await ctx.dataSourceManager.getDataSource(dataSourceKey)?.reload();
        onSubmitted?.();
      },
    });
  };

  return isBulk ? (
    <Button icon={<DeleteOutlined />} disabled={!tables.length} onClick={remove}>
      {children || t('Delete')}
    </Button>
  ) : (
    <a onClick={remove}>{children || t('Delete')}</a>
  );
}
