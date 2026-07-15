import { describe, expect, it } from 'vitest';
import { applyReadonlyMysqlOptions, classifyCompatibility, READONLY_UNAVAILABLE_ACTIONS } from '../compatibility';
import { toDatabaseOptions } from '../readonly-mysql-data-source';

describe('readonly MySQL compatibility', () => {
  it('classifies a single primary key', () => {
    expect(classifyCompatibility([{ name: 'id', type: 'bigInt', primaryKey: true }])).toMatchObject({
      kind: 'single-primary-key',
      filterTargetKey: 'id',
    });
  });

  it('preserves a composite primary key', () => {
    expect(
      classifyCompatibility([
        { name: 'tenantId', type: 'bigInt', primaryKey: true },
        { name: 'code', type: 'string', primaryKey: true },
      ]),
    ).toMatchObject({ kind: 'composite-primary-key', filterTargetKey: ['tenantId', 'code'] });
  });

  it('uses a unique field when no primary key exists', () => {
    expect(classifyCompatibility([{ name: 'email', type: 'string', unique: true }])).toMatchObject({
      kind: 'unique-key',
      filterTargetKey: 'email',
    });
  });

  it('keeps keyless collections listable without an unsafe target key', () => {
    const collection = applyReadonlyMysqlOptions({
      name: 'events',
      filterTargetKey: 'id',
      fields: [{ name: 'message', type: 'string' }],
    });
    expect(collection.filterTargetKey).toBeUndefined();
    expect(collection.readonlyMysqlCompatibility).toMatchObject({ kind: 'keyless', safeForRecordLookup: false });
    expect(collection.unavailableActions).toEqual(READONLY_UNAVAILABLE_ACTIONS);
    expect(collection).toMatchObject({ introspected: true, isDBInstance: true });
  });

  it('maps saved options to MySQL database options', () => {
    expect(
      toDatabaseOptions({
        host: 'db.example.com',
        port: '3307',
        database: 'reporting',
        username: 'reader',
        password: 'secret',
        enableSSL: true,
        connectTimeout: '12000',
        pool: { max: '8', min: '2' },
      }),
    ).toMatchObject({
      dialect: 'mysql',
      host: 'db.example.com',
      port: 3307,
      database: 'reporting',
      username: 'reader',
      password: 'secret',
      pool: { max: 8, min: 2, acquire: 12000 },
      dialectOptions: { connectTimeout: 12000, ssl: { rejectUnauthorized: true } },
    });
  });
});
