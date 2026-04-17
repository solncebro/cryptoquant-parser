import { config as loadEnvironment } from 'dotenv';
import { spawnSync } from 'node:child_process';

interface EnvironmentVariables {
  postgresDatabase: string;
  postgresUser: string;
  postgresPassword: string;
}

function getEnvironmentFilePath(): string {
  const environmentFilePath = process.argv[2] ?? '.env';

  return environmentFilePath;
}

function getEnvironmentVariables(): EnvironmentVariables {
  const postgresDatabase = process.env.POSTGRES_DATABASE;
  const postgresUser = process.env.POSTGRES_USER;
  const postgresPassword = process.env.POSTGRES_PASSWORD;

  if (!postgresDatabase) {
    throw new Error('POSTGRES_DATABASE is required');
  }

  if (!postgresUser) {
    throw new Error('POSTGRES_USER is required');
  }

  if (!postgresPassword) {
    throw new Error('POSTGRES_PASSWORD is required');
  }

  return {
    postgresDatabase,
    postgresUser,
    postgresPassword,
  };
}

function escapeSqlLiteral(value: string): string {
  return value.replaceAll("'", "''");
}

function runPsqlCommand(command: string, databaseName?: string): void {
  const commandArgumentList = ['-u', 'postgres', 'psql'];

  if (databaseName) {
    commandArgumentList.push('-d', databaseName);
  }

  commandArgumentList.push('-c', command);

  const result = spawnSync('sudo', commandArgumentList, {
    stdio: 'inherit',
  });

  if (result.status === 0) {
    return;
  }

  const error =
    result.error ?? new Error(`psql command failed with status ${result.status ?? 1}`);

  throw error;
}

function createDatabase(postgresDatabase: string): void {
  try {
    runPsqlCommand(`CREATE DATABASE "${postgresDatabase}";`);
  } catch {
    return;
  }
}

function createUser(postgresUser: string, postgresPassword: string): void {
  const escapedPassword = escapeSqlLiteral(postgresPassword);

  try {
    runPsqlCommand(`CREATE USER "${postgresUser}" WITH PASSWORD '${escapedPassword}';`);
  } catch {
    return;
  }
}

function grantSchemaAccess(postgresDatabase: string, postgresUser: string): void {
  runPsqlCommand(
    `GRANT ALL ON SCHEMA public TO "${postgresUser}";
GRANT ALL ON ALL TABLES IN SCHEMA public TO "${postgresUser}";
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO "${postgresUser}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO "${postgresUser}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO "${postgresUser}";`,
    postgresDatabase,
  );
}

function run(): void {
  const environmentFilePath = getEnvironmentFilePath();
  const environmentResult = loadEnvironment({
    path: environmentFilePath,
  });

  if (environmentResult.error) {
    throw new Error(`Environment file ${environmentFilePath} was not found`);
  }

  const { postgresDatabase, postgresUser, postgresPassword } = getEnvironmentVariables();

  createDatabase(postgresDatabase);
  createUser(postgresUser, postgresPassword);
  grantSchemaAccess(postgresDatabase, postgresUser);

  console.log(`Access granted for ${postgresUser} on database ${postgresDatabase}`);
}

run();
