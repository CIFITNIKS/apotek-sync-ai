import { Buffer } from "node:buffer";
import { log } from "node:console";
import process from "node:process";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

if (process.env.NODE_ENV === "production") {
  throw new Error("Demo users are disabled when NODE_ENV=production");
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

const accounts = [
  {
    name: "Pemilik Demo [SINTETIS]",
    username: "aimar1",
    role: "pemilik",
    password: process.env.LOCAL_DEMO_AIMAR1_PASSWORD,
  },
  {
    name: "Admin Demo [SINTETIS]",
    username: "aimar2",
    role: "admin",
    password: process.env.LOCAL_DEMO_AIMAR2_PASSWORD,
  },
  {
    name: "Kasir Demo [SINTETIS]",
    username: "aimar3",
    role: "kasir",
    password: process.env.LOCAL_DEMO_AIMAR3_PASSWORD,
  },
];

for (const account of accounts) {
  if (!account.password || account.password.length < 12) {
    throw new Error(`${account.username} requires a local demo password of at least 12 characters`);
  }
  if (Buffer.byteLength(account.password, "utf8") > 72) {
    throw new Error(`${account.username} password must be at most 72 UTF-8 bytes`);
  }
}

if (new Set(accounts.map((account) => account.password)).size !== accounts.length) {
  throw new Error("Each local demo account must have a different password");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();

try {
  await client.query("BEGIN");

  for (const account of accounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    const result = await client.query(
      `INSERT INTO users (name, username, password_hash, role, is_active, is_synthetic)
       VALUES ($1, $2, $3, $4, true, true)
       ON CONFLICT (username) DO UPDATE
       SET name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           is_active = true,
           updated_at = now()
       WHERE users.is_synthetic = true
       RETURNING username`,
      [account.name, account.username, passwordHash, account.role],
    );

    if (result.rowCount !== 1) {
      throw new Error(`Refusing to overwrite non-synthetic account "${account.username}"`);
    }
  }

  await client.query("COMMIT");
  log("Local demo accounts are ready: aimar1 (pemilik), aimar2 (admin), aimar3 (kasir).");
  log("Passwords are read from .env and are not printed.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
