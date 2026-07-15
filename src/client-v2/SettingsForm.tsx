import { EnvVariableInput } from '@nocobase/client-v2';
import { Col, Form, InputNumber, Row, Switch } from 'antd';
import React from 'react';
import { useT } from './locale';

export function SettingsForm() {
  const t = useT();
  const required = [{ required: true, message: t('This field is required') }];

  return (
    <>
      <Form.Item name={['options', 'addAllCollections']} initialValue={false} hidden>
        <input type="hidden" />
      </Form.Item>
      <Row gutter={16}>
        <Col span={16}>
          <Form.Item label={t('Host')} name={['options', 'host']} rules={required}>
            <EnvVariableInput placeholder="127.0.0.1" />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={t('Port')} name={['options', 'port']} rules={required}>
            <InputNumber min={1} max={65535} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label={t('Database')} name={['options', 'database']} rules={required}>
        <EnvVariableInput />
      </Form.Item>
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item label={t('Username')} name={['options', 'username']} rules={required}>
            <EnvVariableInput />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item label={t('Password')} name={['options', 'password']}>
            <EnvVariableInput password />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label={t('Enable SSL')} name={['options', 'enableSSL']} valuePropName="checked">
        <Switch />
      </Form.Item>
      <Row gutter={16}>
        <Col span={8}>
          <Form.Item label={t('Connect timeout (ms)')} name={['options', 'connectTimeout']}>
            <InputNumber min={1000} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={t('Pool maximum')} name={['options', 'pool', 'max']}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col span={8}>
          <Form.Item label={t('Pool minimum')} name={['options', 'pool', 'min']}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>
    </>
  );
}

export default SettingsForm;
