import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "@/env";
import * as schema from "./schema";

const createPool = () =>
  mysql.createPool({
    uri: env.DATABASE_URL,
    connectionLimit: Number(process.env.DB_POOL_SIZE ?? 20),
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    timezone: "Z",
    supportBigNumbers: true,
    allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === "true",
  });

const globalForDb = globalThis as unknown as {
  pool: ReturnType<typeof createPool> | undefined;
};

export const pool = globalForDb.pool ?? createPool();

if (env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema, mode: "default" });

export type Db = typeof db;