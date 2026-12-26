import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const isDatabaseConfigured = Boolean(
  process.env['SQL_HOST'] && process.env['SQL_DB_NAME'] && process.env['SQL_USER'],
);

function createMockDb(): NodePgDatabase<typeof schema> {
  const createChain = (): unknown => {
    const fn = () => createChain();
    return new Proxy(fn, {
      get(_target, prop) {
        if (prop === 'then') {
          return (resolve: (value: unknown[]) => void) => resolve([]);
        }
        if (prop === 'catch' || prop === 'finally') {
          return () => Promise.resolve([]);
        }
        return fn;
      },
      apply() {
        return createChain();
      },
    });
  };

  return new Proxy({} as NodePgDatabase<typeof schema>, {
    get(_target, prop) {
      if (prop === 'query') {
        return new Proxy(
          {},
          {
            get: () => ({
              findMany: async () => [],
              findFirst: async () => null,
              findUnique: async () => null,
              create: async (d: { data?: unknown }) => d?.data ?? {},
              update: async (d: { data?: unknown }) => d?.data ?? {},
              delete: async () => ({}),
            }),
          },
        );
      }
      return () => createChain();
    },
  });
}

export const createPool = () => {
  if (!isDatabaseConfigured) return undefined;
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

let db: NodePgDatabase<typeof schema>;
const pool = createPool();
if (pool) {
  try {
    db = drizzle(pool, { schema });
  } catch {
    console.warn('[AI Studio] Database not connected — using mock');
    db = createMockDb();
  }
} else {
  console.warn('[AI Studio] Database not connected — using mock');
  db = createMockDb();
}

export { db };
