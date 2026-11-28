import fs from 'node:fs';
import path from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { entities } from '../entities/index.js';

/**
 * Builds TypeORM options from DATABASE_URL.
 * - sqlite:./path/to/file.sqlite  -> better-sqlite3 (local development)
 * - postgres://...                -> PostgreSQL
 */
export function buildDataSourceOptions(url: string): DataSourceOptions {
  if (url.startsWith('postgres')) {
    return {
      type: 'postgres',
      url,
      entities,
      synchronize: process.env.NODE_ENV !== 'production',
      logging: process.env.TYPEORM_LOGGING === 'true',
    };
  }

  const filePath = url.replace(/^sqlite:/, '');
  const absolute = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });

  return {
    type: 'better-sqlite3',
    database: absolute,
    entities,
    synchronize: true,
    logging: process.env.TYPEORM_LOGGING === 'true',
  };
}
