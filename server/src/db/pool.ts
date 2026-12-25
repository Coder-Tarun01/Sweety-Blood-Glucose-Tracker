import { Pool, type PoolClient, type QueryResult, type QueryResultRow, types } from 'pg';
import { getEnv } from '../config/env.js';

// Keep PostgreSQL DATE columns (OID 1082) as plain 'YYYY-MM-DD' strings
// so calendar dates are never shifted by JS Date timezone conversion.
types.setTypeParser(1082, (value: string) => value);

let poolInstance: Pool | null = null;

export function createPool(connectionString: string): Pool {
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getPool(): Pool {
  if (!poolInstance) {
    const env = getEnv();
    const connectionString =
      env.NODE_ENV === 'test' && env.TEST_DATABASE_URL
        ? env.TEST_DATABASE_URL
        : env.DATABASE_URL;
    poolInstance = createPool(connectionString);
  }
  return poolInstance;
}

export function setPool(pool: Pool): void {
  poolInstance = pool;
}

export async function closePool(): Promise<void> {
  if (poolInstance) {
    const current = poolInstance;
    poolInstance = null;
    await current.end();
  }
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
