// The URL itself is defined in vitest.config.ts (default or TEST_DATABASE_URL)
export function getTestDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL;

  if (!url) {
    throw new Error("TEST_DATABASE_URL is not set (see vitest.config.ts)");
  }

  return url;
}

// Safety net: integration tests DELETE all data, so they must never run
// against a database whose name does not clearly say it is a test database.
export function assertSafeTestDatabase(url: string) {
  const databaseName = new URL(url).pathname.replace("/", "");

  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `Refusing to run integration tests on database "${databaseName}". ` +
        `The database name must end with "_test".`,
    );
  }
}
