import 'dotenv/config';
import type { AppConfig } from './config.types';

function loadConfig(): AppConfig {
  const cryptoquantApiKey = process.env.CRYPTOQUANT_API_KEY;
  const host = process.env.POSTGRES_HOST;
  const user = process.env.POSTGRES_USER;
  const password = process.env.POSTGRES_PASSWORD;
  const database = process.env.POSTGRES_DATABASE;

  if (!cryptoquantApiKey) {
    throw new Error('CRYPTOQUANT_API_KEY is required');
  }

  if (!host) {
    throw new Error('POSTGRES_HOST is required');
  }

  if (!user) {
    throw new Error('POSTGRES_USER is required');
  }

  if (!password) {
    throw new Error('POSTGRES_PASSWORD is required');
  }

  if (!database) {
    throw new Error('POSTGRES_DATABASE is required');
  }

  return {
    cryptoquantApiKey,
    postgres: {
      host,
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      user,
      password,
      database,
    },
    telegram: {
      botToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
      reportChatId: process.env.TELEGRAM_REPORT_CHAT_ID ?? '',
    },
    betterStackToken: process.env.BETTERSTACK_TOKEN ?? '',
    betterStackEndpoint: process.env.BETTERSTACK_ENDPOINT ?? '',
  };
}

const config = loadConfig();

export { config };
export type { AppConfig } from './config.types';
