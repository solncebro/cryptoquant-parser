interface PostgresConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

interface TelegramConfig {
  botToken: string;
  reportChatId: string;
}

interface AppConfig {
  cryptoquantApiKey: string;
  postgres: PostgresConfig;
  telegram: TelegramConfig;
  betterStackToken: string;
  betterStackEndpoint: string;
}

export type { PostgresConfig, AppConfig };
