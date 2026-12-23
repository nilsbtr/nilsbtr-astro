import { DATABASE_URL } from "astro:env/server";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

declare global {
  // Reuse the pool during hot reloads in development.
  var __nilsbtrPool: Pool | undefined;
}

const globalForDb = globalThis as typeof globalThis & {
  __nilsbtrPool?: Pool;
};

const pool = globalForDb.__nilsbtrPool ?? new Pool({ connectionString: DATABASE_URL });

if (import.meta.env.DEV) {
  globalForDb.__nilsbtrPool = pool;
}

export const db = drizzle(pool, { schema });
