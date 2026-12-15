import { defineConfig } from "drizzle-kit";
import { readFileSync } from "node:fs";

// Load DATABASE_URL from the repo-root .env when it is not already set
if (!process.env.DATABASE_URL) {
  try {
    for (const line of readFileSync("../../.env", "utf8").split("\n")) {
      const m = line.match(/^DATABASE_URL=(.*)$/);
      if (m) process.env.DATABASE_URL = m[1];
    }
  } catch {}
}

export default defineConfig({
  schema: "./src/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
