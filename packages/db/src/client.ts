import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Scripts (seed) run outside Next.js, so load the repo's .env when needed
if (!process.env.DATABASE_URL) {
  try { process.loadEnvFile(new URL("../../../.env", import.meta.url)); } catch { /* no .env file: rely on real environment */ }
}
const url = process.env.DATABASE_URL;
if (!url && process.env.NEXT_PHASE !== "phase-production-build") console.warn("DATABASE_URL is not set");

// One pool per process, reused across hot reloads in development. Connects on first query.
const g = globalThis as unknown as { __pg?: ReturnType<typeof postgres> };
const client = g.__pg ?? postgres(url ?? "postgres://localhost:5432/unset", { max: Number(process.env.DB_POOL_MAX ?? 10), prepare: process.env.DB_PREPARE !== "false" });
if (process.env.NODE_ENV !== "production") g.__pg = client;

export const db = drizzle(client, { schema });
export type DB = typeof db;
