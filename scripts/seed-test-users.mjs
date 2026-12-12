import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

const testUsers = [
  {
    name: "Test Admin",
    email: "admin123@gmail.com",
    password: "admin123",
    role: "admin",
  },
  {
    name: "Test Superadmin",
    email: "superadmin123@gmail.com",
    password: "superadmin123",
    role: "superadmin",
  },
  {
    name: "Test Manager",
    email: "manager123@gmail.com",
    password: "manager123",
    role: "manager",
  },
  {
    name: "Test Worker",
    email: "worker123@gmail.com",
    password: "worker123",
    role: "worker",
  },
];

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed test users in a production environment.");
  process.exitCode = 1;
} else if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required. Set it in the root .env file.");
  process.exitCode = 1;
} else {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    for (const user of testUsers) {
      const passwordHash = await bcrypt.hash(user.password, 12);

      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4::user_role)
         ON CONFLICT (email) DO NOTHING
         RETURNING email`,
        [user.name, user.email, passwordHash, user.role],
      );

      if (result.rowCount) {
        console.log(`Created ${user.role}: ${user.email}`);
      } else {
        console.log(`Skipped existing account: ${user.email}`);
      }
    }
  } catch (error) {
    console.error("Failed to seed test users:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
