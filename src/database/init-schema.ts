import { config as loadEnvironment } from 'dotenv';
import { join } from 'node:path';
import postgres from 'postgres';

loadEnvironment();

const host = process.env.POSTGRES_HOST;
const port = Number(process.env.POSTGRES_PORT ?? 5432);
const user = process.env.POSTGRES_USER;
const password = process.env.POSTGRES_PASSWORD;
const database = process.env.POSTGRES_DATABASE;

if (!host) {
  throw new Error('POSTGRES_HOST is required');
}

if (!user) {
  throw new Error('POSTGRES_USER is required');
}

if (password === undefined) {
  throw new Error('POSTGRES_PASSWORD is required');
}

if (!database) {
  throw new Error('POSTGRES_DATABASE is required');
}

async function runInitSchema() {
  const sql = postgres({
    host,
    port,
    user,
    password,
    database,
    max: 1,
  });

  const schemaFilePath = join(__dirname, '..', '..', 'database', 'partitioned-schema.sql');

  try {
    await sql.file(schemaFilePath);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

runInitSchema().catch((error) => {
  console.error(error);

  process.exit(1);
});
