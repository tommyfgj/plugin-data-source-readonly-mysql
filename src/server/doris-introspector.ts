import { DatabaseIntrospector, type tableInfo } from '@nocobase/data-source-manager';
import type { ColumnsDescription } from 'sequelize';

export type DorisKeyModel = 'UNIQUE' | 'PRIMARY' | 'DUPLICATE' | 'AGGREGATE' | 'UNKNOWN';

export interface DorisKeyInfo {
  model: DorisKeyModel;
  columns: string[];
}

const DORIS_FIELD_TYPE_MAP = {
  largeint: 'bigInt',
  datev2: 'dateOnly',
  datetimev2: ['datetimeNoTz', 'datetimeTz', 'date'],
  decimalv2: 'decimal',
  decimalv3: 'decimal',
  jsonb: ['json', 'text'],
  ipv4: 'string',
  ipv6: 'string',
  array: 'text',
  map: 'text',
  struct: 'text',
  bitmap: 'text',
  hll: 'text',
  quantile_state: 'text',
  variant: ['json', 'text'],
};

function normalizeIdentifier(value: string) {
  return value.trim().replace(/^["'`]+|["'`]+$/g, '');
}

export class DorisIntrospector extends DatabaseIntrospector {
  private readonly keyInfoCache = new Map<string, DorisKeyInfo>();

  protected getFieldTypeMap() {
    return {
      ...super.getFieldTypeMap(),
      ...DORIS_FIELD_TYPE_MAP,
    };
  }

  protected extractTypeFromDefinition(rawType: string) {
    const normalized = rawType.trim().toLowerCase();
    const complexType = ['array', 'map', 'struct'].find((type) => normalized.startsWith(`${type}<`));
    return complexType || super.extractTypeFromDefinition(rawType);
  }

  private getSchema(table?: tableInfo) {
    return table?.schema || this.db.options.database;
  }

  async getTableList() {
    const [rows] = await this.db.sequelize.query(
      `SELECT TABLE_NAME
         FROM information_schema.tables
        WHERE TABLE_SCHEMA = :schema AND TABLE_TYPE <> 'VIEW'
        ORDER BY TABLE_NAME`,
      { replacements: { schema: this.getSchema() } },
    );
    return (rows as Array<{ TABLE_NAME?: string; table_name?: string }>)
      .map((row) => row.TABLE_NAME || row.table_name)
      .filter((name): name is string => Boolean(name));
  }

  async getViewList() {
    const [rows] = await this.db.sequelize.query(
      `SELECT TABLE_NAME
         FROM information_schema.tables
        WHERE TABLE_SCHEMA = :schema AND TABLE_TYPE = 'VIEW'
        ORDER BY TABLE_NAME`,
      { replacements: { schema: this.getSchema() } },
    );
    return (rows as Array<{ TABLE_NAME?: string; table_name?: string }>)
      .map((row) => row.TABLE_NAME || row.table_name)
      .filter((name): name is string => Boolean(name));
  }

  async getDorisKeyInfo(table: tableInfo): Promise<DorisKeyInfo> {
    const cacheKey = `${this.getSchema(table)}.${table.tableName}`;
    const cached = this.keyInfoCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    let result: DorisKeyInfo = { model: 'UNKNOWN', columns: [] };
    try {
      const escapedTableName = table.tableName.replace(/`/g, '``');
      const [rows] = await this.db.sequelize.query(`SHOW CREATE TABLE \`${escapedTableName}\``);
      const row = (rows as Array<Record<string, unknown>>)[0] || {};
      const createSql = String(row['Create Table'] || row['Create View'] || Object.values(row)[1] || '');
      const match = createSql.match(/\b(UNIQUE|PRIMARY|DUPLICATE|AGGREGATE)\s+KEY\s*\(([^)]+)\)/i);
      if (match) {
        result = {
          model: match[1].toUpperCase() as DorisKeyModel,
          columns: match[2].split(',').map(normalizeIdentifier).filter(Boolean),
        };
      }
    } catch (error) {
      this.db.logger.warn(`Unable to read Doris key model for "${table.tableName}"`, { error });
    }

    this.keyInfoCache.set(cacheKey, result);
    return result;
  }

  peekDorisKeyInfo(table: tableInfo) {
    return this.keyInfoCache.get(`${this.getSchema(table)}.${table.tableName}`);
  }

  async getTableColumnsInfo(table: tableInfo): Promise<ColumnsDescription> {
    const [rows] = await this.db.sequelize.query(
      `SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_COMMENT, EXTRA
         FROM information_schema.columns
        WHERE TABLE_SCHEMA = :schema AND TABLE_NAME = :tableName
        ORDER BY ORDINAL_POSITION`,
      { replacements: { schema: this.getSchema(table), tableName: table.tableName } },
    );
    const keyInfo = await this.getDorisKeyInfo(table);
    const stableKey = keyInfo.model === 'UNIQUE' || keyInfo.model === 'PRIMARY';

    return Object.fromEntries(
      (
        rows as Array<{
          COLUMN_NAME: string;
          COLUMN_TYPE: string;
          IS_NULLABLE: string;
          COLUMN_DEFAULT: unknown;
          COLUMN_COMMENT?: string;
          EXTRA?: string;
        }>
      ).map((column) => [
        column.COLUMN_NAME,
        {
          type: column.COLUMN_TYPE,
          allowNull: column.IS_NULLABLE === 'YES',
          defaultValue: column.COLUMN_DEFAULT,
          comment: column.COLUMN_COMMENT,
          primaryKey: stableKey && keyInfo.columns.includes(column.COLUMN_NAME),
          autoIncrement: String(column.EXTRA || '')
            .toLowerCase()
            .includes('auto_increment'),
        },
      ]),
    ) as ColumnsDescription;
  }

  async getTableConstraints(table: tableInfo) {
    const keyInfo = await this.getDorisKeyInfo(table);
    if (!['UNIQUE', 'PRIMARY'].includes(keyInfo.model) || !keyInfo.columns.length) {
      return [];
    }
    return [
      {
        name: `${table.tableName}_${keyInfo.model.toLowerCase()}_key`,
        unique: true,
        fields: keyInfo.columns.map((attribute) => ({ attribute })),
      },
    ];
  }
}
