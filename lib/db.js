import crypto from "node:crypto";
import { Pool } from "pg";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class DatabaseConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

function getPool() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new DatabaseConfigError(
      "DATABASE_URL is not configured. Add your Neon or Supabase Postgres URL to .env.local."
    );
  }

  if (!globalThis.__cloudwisePgPool) {
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1") ||
      connectionString.includes("sslmode=disable");

    globalThis.__cloudwisePgPool = new Pool({
      connectionString,
      max: 5,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }

  return globalThis.__cloudwisePgPool;
}

async function ensureScenariosTable(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS scenarios (
      id UUID PRIMARY KEY,
      name TEXT NOT NULL,
      workload JSONB NOT NULL,
      result JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function createScenario({ name, workload, result }) {
  const pool = getPool();
  await ensureScenariosTable(pool);

  const id = crypto.randomUUID();
  const { rows } = await pool.query(
    `
    INSERT INTO scenarios (id, name, workload, result)
    VALUES ($1, $2, $3::jsonb, $4::jsonb)
    RETURNING id, name, workload, result, created_at
    `,
    [id, name, JSON.stringify(workload), JSON.stringify(result)]
  );

  return rows[0];
}

export async function listScenarios(limit = 50) {
  const pool = getPool();
  await ensureScenariosTable(pool);

  const { rows } = await pool.query(
    `
    SELECT id, name, workload, result, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT $1
    `,
    [limit]
  );

  return rows;
}

export async function getScenarioById(id) {
  if (!UUID_REGEX.test(id)) return null;

  const pool = getPool();
  await ensureScenariosTable(pool);

  const { rows } = await pool.query(
    `
    SELECT id, name, workload, result, created_at
    FROM scenarios
    WHERE id = $1
    `,
    [id]
  );

  return rows[0] || null;
}
