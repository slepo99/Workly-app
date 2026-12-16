import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import bcrypt from "bcryptjs";
import { createError } from "h3";
import { db } from "~~/server/db";
import { registerUser, loginUser } from "~~/server/services/auth.service";

// Replace the real database module with a fake.
// The real one would create a PostgreSQL connection pool.
vi.mock("~~/server/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

const dbMock = vi.mocked(db);

// Teaches the fake db: "db.select().from().where() resolves to these rows"
function mockSelectResult(rows: unknown[]) {
  const where = vi.fn().mockResolvedValue(rows);
  const from = vi.fn(() => ({ where }));

  dbMock.select.mockReturnValue({ from } as any);
}

// Teaches the fake db: "db.insert().values().returning() resolves to these rows"
function mockInsertResult(rows: unknown[]) {
  const returning = vi.fn().mockResolvedValue(rows);
  const values = vi.fn((_data: unknown) => ({ returning }));

  dbMock.insert.mockReturnValue({ values } as any);

  return { values, returning };
}

const publicUser = {
  id: "user-1",
  name: "Test User",
  email: "test@example.com",
  role: "worker",
  position: null,
  avatar: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
};

beforeEach(() => {
  vi.resetAllMocks();
  // The service uses the Nitro auto-import createError, which does not exist in plain Node
  vi.stubGlobal("createError", createError);
});

describe("registerUser", () => {
  const input = {
    name: "Test User",
    email: "test@example.com",
    password: "secret123",
  };

  it("rejects with 409 when the email is already registered", async () => {
    mockSelectResult([{ id: "existing" }]);
    const { values } = mockInsertResult([publicUser]);

    await expect(registerUser(input)).rejects.toMatchObject({
      statusCode: 409,
      statusMessage: "User with this email already exists",
    });

    expect(values).not.toHaveBeenCalled();
  });

  it("returns the created user", async () => {
    mockSelectResult([]);
    mockInsertResult([publicUser]);

    const result = await registerUser(input);

    expect(result).toEqual(publicUser);
  });

  it("saves a bcrypt hash instead of the plain password", async () => {
    mockSelectResult([]);
    const { values } = mockInsertResult([publicUser]);

    await registerUser(input);

    const saved = values.mock.calls[0]![0] as {
      name: string;
      email: string;
      passwordHash: string;
    };

    expect(saved.name).toBe("Test User");
    expect(saved.email).toBe("test@example.com");
    expect(saved.passwordHash).not.toBe("secret123");
    expect(saved.passwordHash.startsWith("$2")).toBe(true);
    expect(await bcrypt.compare("secret123", saved.passwordHash)).toBe(true);
  });

  it("does not ask the database to return the password hash", async () => {
    mockSelectResult([]);
    const { returning } = mockInsertResult([publicUser]);

    await registerUser(input);

    const requestedFields = returning.mock.calls[0]![0];

    expect(requestedFields).not.toHaveProperty("passwordHash");
  });

  it("rejects with 500 when the database returns no created user", async () => {
    mockSelectResult([]);
    mockInsertResult([]);

    await expect(registerUser(input)).rejects.toMatchObject({
      statusCode: 500,
      statusMessage: "Failed to create user",
    });
  });
});

describe("loginUser", () => {
  const password = "secret123";
  let passwordHash: string;

  beforeAll(async () => {
    // A low cost makes hashing fast; the tests only need a valid bcrypt hash
    passwordHash = await bcrypt.hash(password, 4);
  });

  function createDbUser(overrides: Record<string, unknown> = {}) {
    return { ...publicUser, passwordHash, ...overrides };
  }

  it("returns the user when the password is correct", async () => {
    mockSelectResult([createDbUser()]);

    const result = await loginUser({ email: "test@example.com", password });

    expect(result).toEqual(publicUser);
  });

  it("does not return the password hash", async () => {
    mockSelectResult([createDbUser()]);

    const result = await loginUser({ email: "test@example.com", password });

    expect(result).not.toHaveProperty("passwordHash");
  });

  it("rejects with 401 when the user does not exist", async () => {
    mockSelectResult([]);

    await expect(
      loginUser({ email: "nobody@example.com", password }),
    ).rejects.toMatchObject({
      statusCode: 401,
      statusMessage: "Invalid email or password",
    });
  });

  it("rejects with 401 when the user has no password set", async () => {
    mockSelectResult([createDbUser({ passwordHash: null })]);

    await expect(
      loginUser({ email: "test@example.com", password }),
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("rejects with 401 when the password is wrong", async () => {
    mockSelectResult([createDbUser()]);

    await expect(
      loginUser({ email: "test@example.com", password: "wrong-password" }),
    ).rejects.toMatchObject({
      statusCode: 401,
      statusMessage: "Invalid email or password",
    });
  });

  it("gives the same error for an unknown email and a wrong password", async () => {
    mockSelectResult([]);
    const unknownEmailError = await loginUser({
      email: "nobody@example.com",
      password,
    }).catch((error) => error);

    mockSelectResult([createDbUser()]);
    const wrongPasswordError = await loginUser({
      email: "test@example.com",
      password: "wrong-password",
    }).catch((error) => error);

    expect(unknownEmailError.statusCode).toBe(wrongPasswordError.statusCode);
    expect(unknownEmailError.statusMessage).toBe(
      wrongPasswordError.statusMessage,
    );
  });
});
