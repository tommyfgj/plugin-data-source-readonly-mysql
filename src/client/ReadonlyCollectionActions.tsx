import { DownOutlined, ImportOutlined, ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import { useAPIClient, useDataSourceManager, useResourceActionContext } from '@nocobase/client';
import { Button, Dropdown, Modal, Table, message } from 'antd';
import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useT } from './locale';

type TableItem = {
  key: string;
  name: string;
  title: string;
  description?: string;
};

const getErrorMessage = (error: any) =>
  error?.response?.data?.errors?.[0]?.message || error?.message || 'Operation failed';

export function ReadonlyCollectionActions(props: Record<string, any>) {
  const { name: dataSourceKey } = useParams();
  const api = useAPIClient();
  const dataSourceManager = useDataSourceManager();
  const actionContext = useResourceActionContext();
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

  const reload = async () => {
    await dataSourceManager.getDataSource(dataSourceKey).reload();
    await actionContext.refresh?.();
  };

  const openLoadTables = async () => {
    setOpen(true);
    setLoading(true);
    try {
      const response = await api.resource('dataSources').readTables({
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
      message.error(getErrorMessage(error));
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
      await api.resource('dataSources').loadTables({
        values: { dataSourceKey, tables: selectedRowKeys },
      });
      setOpen(false);
      message.success(t('Tables loaded successfully'));
      await reload();
    } catch (error) {
      message.error(getErrorMessage(error));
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
        await api.resource('dataSources').syncFields({
          values: { dataSourceKey },
        });
        message.success(t('Fields synchronized successfully'));
        await reload();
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
        <Button icon={<SyncOutlined />} {...props}>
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
