import 'server-only';
import { MemoryRepo } from './memory';
import { PostgresRepo } from './postgres';
import type { EventsRepo } from './types';

// Engine selection is environment data. The browser never learns a database exists.
export function getRepo(): EventsRepo {
  return process.env.DATABASE_URL ? new PostgresRepo(process.env.DATABASE_URL) : new MemoryRepo();
}
