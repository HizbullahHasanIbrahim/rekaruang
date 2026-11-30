// src/db/index.ts
// Drizzle ORM MySQL connection — only used in Server Components / API routes.
// This file must NEVER be imported from client components.

import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

// Lazy singleton pool — created once per process
let _pool: mysql.Pool | null = null;

function getPool(): mysql.Pool {
  if (!_pool) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL is not set. Add it to .env.local for hybrid storage mode."
      );
    }
    _pool = mysql.createPool({
      uri: url,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return _pool;
}

export function getDb() {
  return drizzle(getPool(), { schema, mode: "default" });
}

export type Db = ReturnType<typeof getDb>;
