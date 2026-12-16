import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { getTestDatabaseUrl, assertSafeTestDatabase } from "./config";

// Runs once before all integration tests: applies the project migrations
// to the test database so its tables match server/db/schema.ts.
export default async function setup() {
  const url = getTestDatabaseUrl();

  assertSafeTestDatabase(url);

  const pool = new Pool({ connectionString: url });

  try {
    await migrate(drizzle(pool), {
      migrationsFolder: fileURLToPath(
        new URL("../../server/db/migrations", import.meta.url),
      ),
    });
  } catch (error) {
    throw new Error(
      "Could not prepare the test database. Is it running? " +
        "Start it with: npm run db:test:up\n" +
        String(error),
    );
  } finally {
    await pool.end();
  }
}
