import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pool?: Pool };

// Pool baru terhubung saat kueri pertama, jadi aman diimpor saat `next build` tanpa DATABASE_URL.
function createPool() {
  return new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
}

const pool = globalForDb.pool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema });
export { schema };
