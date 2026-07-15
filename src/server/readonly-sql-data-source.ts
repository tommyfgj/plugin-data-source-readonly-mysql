import type { Context } from '@nocobase/actions';
import { SequelizeDataSource, type CollectionOptions, type DataSourceOptions } from '@nocobase/data-source-manager';
import { Database, type DatabaseOptions } from '@nocobase/database';
import { applyReadonlyOptions } from './compatibility';

const MAX_TABLES = 500;
const READ_ACTIONS = new Set(['list', 'get', 'query']);

export function toDatabaseOptions(options: DataSourceOptions = {}, defaultPort = 3306): DatabaseOptions {
  const ssl =
    options.ssl || options.enableSSL ? { rejectUnauthorized: options.sslRejectUnauthorized !== false } : undefined;
  return {
    dialect: 'mysql',
    host: options.host,
    port: Number(options.port || defaultPort),
    database: options.database,
    username: options.username,
    password: options.password,
    timezone: options.timezone,
    pool: {
      max: Number(options.pool?.max ?? 10),
      min: Number(options.pool?.min ?? 0),
      acquire: Number(options.pool?.acquire ?? options.connectTimeout ?? 30000),
      idle: Number(options.pool?.idle ?? 10000),
    },
    dialectOptions: {
      ...(options.dialectOptions || {}),
      ...(options.connectTimeout ? { connectTimeout: Number(options.connectTimeout) } : {}),
      ...(ssl ? { ssl } : {}),
    },
  } as DatabaseOptions;
}

export async function testSqlConnection(options: DataSourceOptions, defaultPort: number) {
  const db = new Database(toDatabaseOptions(options, defaultPort));
  try {
    await db.sequelize.authenticate();
    return true;
  } finally {
    await db.close();
  }
}

export abstract class ReadonlySqlDataSource extends SequelizeDataSource {
  protected abstract get sourceLabel(): string;
  protected abstract get sourceType(): string;
  protected abstract get defaultPort(): number;

  init(options: DataSourceOptions = {}) {
    const database = options.databaseInstance instanceof Database ? options.databaseInstance : undefined;
    super.init({
      ...options,
      collectionManager: database ? { database } : toDatabaseOptions(options, this.defaultPort),
    });
    this.collectionManager.removeCollection = (name: string) => this.collectionManager.db.removeCollection(name);

    this.resourceManager.use(
      async (ctx, next) => {
        const actionName = ctx.action?.actionName;
        if (!READ_ACTIONS.has(actionName)) {
          ctx.throw(
            403,
            `Action "${actionName || 'unknown'}" is not allowed on a read-only ${this.sourceLabel} data source`,
          );
        }
        await next();
      },
      { tag: this.sourceType, before: 'acl' },
    );
  }

  protected applyCollectionOptions(collection: CollectionOptions): CollectionOptions {
    return applyReadonlyOptions(collection, this.sourceType);
  }

  protected async introspect(tableName: string): Promise<CollectionOptions> {
    const collection = await this.introspector.getCollection({ tableInfo: { tableName } });
    return this.applyCollectionOptions(collection);
  }

  private register(collection: CollectionOptions) {
    if (!this.collectionManager.hasCollection(collection.name)) {
      this.collectionManager.defineCollection(collection);
    }
  }

  async load(options: { localData?: Record<string, CollectionOptions> } = {}) {
    await this.collectionManager.db.sequelize.authenticate();
    const collections = Object.values(options.localData || {}).slice(0, MAX_TABLES);
    this.emitLoadingProgress({ total: collections.length, loaded: 0 });
    let loaded = 0;
    for (const localCollection of collections) {
      const tableName = localCollection.tableName || localCollection.name;
      try {
        const fresh = await this.introspect(tableName);
        const merged = this.mergeWithLoadedCollections([fresh], {
          [fresh.name]: localCollection,
        })[0];
        this.register(merged);
      } catch (error) {
        this.logger?.warn(`Skipping ${this.sourceLabel} table "${tableName}" because introspection failed`, { error });
      } finally {
        loaded += 1;
        this.emitLoadingProgress({ total: collections.length, loaded });
      }
    }
  }

  async readTables() {
    const tables = (await this.introspector.getTables()).slice(0, MAX_TABLES);
    const loadedTables = new Set(
      this.collectionManager.getCollections().map((collection) => collection.options.tableName || collection.name),
    );
    const result = [];
    for (const name of tables) {
      if (loadedTables.has(name)) {
        continue;
      }
      try {
        const collection = await this.introspect(name);
        result.push({ name, collectionName: collection.name, compatibility: collection.readonlyCompatibility });
      } catch (error) {
        result.push({
          name,
          compatibility: { kind: 'unavailable', safeForRecordLookup: false },
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return result;
  }

  async syncFieldsFromDatabase(ctx: Context, collectionNames?: string[]) {
    const selectedNames = collectionNames?.length ? new Set(collectionNames) : null;
    const collections = this.collectionManager
      .getCollections()
      .filter((collection) => !selectedNames || selectedNames.has(collection.name));

    for (const current of collections) {
      const fresh = await this.introspect(current.options.tableName || current.name);
      const currentFields = [...current.fields.values()].map((field) => field.options);
      const merged = this.mergeWithLoadedCollections([fresh], {
        [fresh.name]: {
          ...current.options,
          name: current.name,
          fields: currentFields,
        },
      })[0];
      const freshFieldNames = new Set(merged.fields.map((field) => field.name));
      for (const field of [...current.fields.values()]) {
        if (!freshFieldNames.has(field.name)) {
          current.removeField(field.name);
        }
      }
      this.collectionManager.extendCollection(merged);
      await ctx.db.getRepository('dataSourcesCollections').update({
        filter: {
          dataSourceKey: this.name,
          name: current.name,
        },
        values: merged,
        updateAssociationValues: ['fields'],
        context: ctx,
      });
    }
  }

  async loadTables(ctx: Context, tables: string[] = []) {
    for (const tableName of tables.slice(0, MAX_TABLES)) {
      try {
        const collection = await this.introspect(tableName);
        if (this.collectionManager.hasCollection(collection.name)) {
          continue;
        }
        this.register(collection);
        await ctx.db.getRepository('dataSourcesCollections').create({
          values: {
            ...collection,
            dataSourceKey: this.name,
          },
          updateAssociationValues: ['fields'],
          context: ctx,
        });
      } catch (error) {
        this.logger?.warn(`Skipping ${this.sourceLabel} table "${tableName}" because introspection failed`, { error });
      }
    }
  }

  publicOptions() {
    const { host, port, database, username, timezone, pool, dialectOptions, enableSSL, connectTimeout } = this.options;
    return {
      dialect: 'mysql',
      addAllCollections: false,
      host,
      port,
      database,
      username,
      timezone,
      pool,
      dialectOptions: dialectOptions ? { ...dialectOptions, password: undefined } : undefined,
      enableSSL,
      connectTimeout,
    };
  }

  async cleanCache() {
    for (const collection of [...this.collectionManager.db.collections.values()]) {
      if (collection.options.introspected) {
        this.collectionManager.db.removeCollection(collection.name);
      }
    }
  }

  async close() {
    if (!(this.options.databaseInstance instanceof Database)) {
      await this.collectionManager.db.close();
    }
  }
}
