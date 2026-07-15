import { describe, expect, it, vi } from 'vitest';
import { DorisIntrospector } from '../doris-introspector';
import { toDatabaseOptions } from '../readonly-sql-data-source';

class TestDorisIntrospector extends DorisIntrospector {
  infer(rawType: string) {
    return this.inferFieldTypeByRawType(rawType);
  }
}

function createDb(createSql: string) {
  const query = vi.fn(async (sql: string) => {
    if (sql.includes('information_schema.columns')) {
      return [
        [
          {
            COLUMN_NAME: 'tenant_id',
            COLUMN_TYPE: 'LARGEINT',
            IS_NULLABLE: 'NO',
            COLUMN_DEFAULT: null,
            COLUMN_COMMENT: 'tenant',
            EXTRA: '',
          },
          {
            COLUMN_NAME: 'event_time',
            COLUMN_TYPE: 'DATETIMEV2(3)',
            IS_NULLABLE: 'NO',
            COLUMN_DEFAULT: null,
            COLUMN_COMMENT: '',
            EXTRA: '',
          },
        ],
      ];
    }
    if (sql.startsWith('SHOW CREATE TABLE')) {
      return [[{ Table: 'events', 'Create Table': createSql }]];
    }
    return [[]];
  });

  return {
    options: { database: 'analytics' },
    sequelize: {
      query,
      getDialect: () => 'mysql',
    },
    logger: {
      warn: vi.fn(),
    },
  } as any;
}

describe('Doris introspector', () => {
  it('treats Doris UNIQUE KEY columns as a stable composite key', async () => {
    const db = createDb('CREATE TABLE events (...) UNIQUE KEY(`tenant_id`, `event_time`)');
    const introspector = new TestDorisIntrospector({ db });
    const tableInfo = { tableName: 'events' };

    const columns = await introspector.getTableColumnsInfo(tableInfo);
    const constraints = await introspector.getTableConstraints(tableInfo);

    expect(columns.tenant_id).toMatchObject({ type: 'LARGEINT', primaryKey: true, allowNull: false });
    expect(columns.event_time).toMatchObject({ type: 'DATETIMEV2(3)', primaryKey: true });
    expect(constraints[0]).toMatchObject({
      unique: true,
      fields: [{ attribute: 'tenant_id' }, { attribute: 'event_time' }],
    });
  });

  it('does not mistake DUPLICATE KEY columns for unique record identifiers', async () => {
    const db = createDb('CREATE TABLE events (...) DUPLICATE KEY(`tenant_id`, `event_time`)');
    const introspector = new TestDorisIntrospector({ db });
    const tableInfo = { tableName: 'events' };

    const columns = await introspector.getTableColumnsInfo(tableInfo);

    expect(columns.tenant_id.primaryKey).toBe(false);
    expect(await introspector.getTableConstraints(tableInfo)).toEqual([]);
  });

  it('maps Doris-specific scalar and complex types to readable NocoBase fields', () => {
    const introspector = new TestDorisIntrospector({ db: createDb('') });

    expect(introspector.infer('LARGEINT')).toMatchObject({ type: 'bigInt' });
    expect(introspector.infer('DATETIMEV2(3)')).toMatchObject({ type: 'datetimeNoTz' });
    expect(introspector.infer('ARRAY<INT>')).toMatchObject({ type: 'text' });
  });

  it('uses the Doris query port by default while keeping the MySQL dialect', () => {
    expect(toDatabaseOptions({ host: 'doris.local' }, 9030)).toMatchObject({
      dialect: 'mysql',
      host: 'doris.local',
      port: 9030,
    });
  });
});
