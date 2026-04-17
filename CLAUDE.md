# CryptoQuant Parser

Сборщик on-chain метрик CryptoQuant для BTC с хранением в PostgreSQL.

## Команды

| Команда | Описание |
|---------|----------|
| `yarn dev` | Запуск через tsx (разработка) |
| `yarn build` | Линтинг + компиляция TypeScript (`yarn lint && rm -rf dist && tsc`) |
| `yarn start` | Запуск скомпилированного `dist/cryptoquantParserNode.js` |
| `yarn lint` | ESLint для `src/` |
| `yarn format` | Prettier — форматирование `src/` |
| `yarn format:check` | Prettier — проверка форматирования |
| `yarn database:setup` | Создание БД, пользователя и выдача прав (`dist/database/setup.js`, по умолчанию читает `.env`, иначе путь к файлу первым аргументом) |
| `yarn database:init` | Создание таблиц с нуля по `database/partitioned-schema.sql` (`dist/database/init-schema.js`, читает `.env`; **удаляет** перечисленные в SQL таблицы и данные) |
| `yarn deploy` | `build` + `ssh` + `rsync` на `root@209.38.110.21:/opt/cryptoquant-parser/` + удалённый `yarn install --immutable` (параметры сервера править вручную) |

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `CRYPTOQUANT_API_KEY` | API-ключ CryptoQuant (обязательный) |
| `POSTGRES_HOST` | Хост PostgreSQL (обязательный) |
| `POSTGRES_PORT` | Порт PostgreSQL (по умолчанию `5432`) |
| `POSTGRES_USER` | Пользователь PostgreSQL (обязательный) |
| `POSTGRES_PASSWORD` | Пароль PostgreSQL (обязательный) |
| `POSTGRES_DATABASE` | Имя базы данных PostgreSQL (обязательный) |
| `TELEGRAM_BOT_TOKEN` | Токен Telegram-бота для отчётов (опционально) |
| `TELEGRAM_REPORT_CHAT_ID` | Чат или канал для отчётов (опционально) |
| `BETTERSTACK_TOKEN` | Токен источника Logtail/Better Stack (опционально) |
| `BETTERSTACK_ENDPOINT` | Хост или полный URL ingest для Logtail (опционально). Если задан только хост — к нему добавляется префикс `https://`. Транспорт `@logtail/pino` подключается только если заданы **оба**: `BETTERSTACK_TOKEN` и `BETTERSTACK_ENDPOINT` |

Пример: см. `.env.example`.

## Стек

- **Runtime**: Node.js, TypeScript (ES2022, CommonJS)
- **Package manager**: Yarn 4 (`node-modules` через `.yarnrc.yml`)
- **ORM**: Drizzle ORM + postgres.js
- **API-клиент**: `@solncebro/cryptoquant-sdk` (`file:../cryptoquant-sdk` — линк на локальный SDK)
- **Логирование**: `pino` (^9.6), `pino-pretty` (^10.3.1 в devDependencies), `@logtail/pino`
- **Уведомления**: `@solncebro/telegram-engine` (опционально при заданных Telegram env)
- **Линтинг**: ESLint (flat config) + Prettier

## Ключевые файлы

| Файл | Назначение |
|------|-----------|
| `src/cryptoquantParserNode.ts` | Точка входа — проверка БД, запуск сборщиков через `collectorEntryList` в цикле, итоговый отчёт в лог и Telegram, `queryClient.end()`, `flushAndClosePinoLogger()` перед `process.exit()` |
| `src/config.types.ts` | Интерфейсы `AppConfig` (`cryptoquantApiKey`, `postgres`, `telegram`, `betterStackToken`, `betterStackEndpoint`), `PostgresConfig` |
| `src/config.ts` | Валидация env-переменных, экспорт `config` |
| `src/cryptoquant.ts` | Клиент CryptoQuant SDK (`cryptoquant`) |
| `src/configs/pino.config.ts` | Логгер Pino: файл (`logs/output.logs`) и stdout через `pino-pretty`; при заданных `BETTERSTACK_TOKEN` и `BETTERSTACK_ENDPOINT` — ещё `@logtail/pino`; экспортирует `flushAndClosePinoLogger()` (таймаут 10 с) |
| `src/configs/telegram.config.ts` | `createBot` / `createSender` из `@solncebro/telegram-engine`, функция `sendTelegramReport`; `truncateMessage` обрезает сообщения до 3500 символов перед отправкой |
| `src/configs/cryptoquant-plan.config.ts` | Конфигурация плана CryptoQuant: `rateLimit` (6000), `batchDelayMilliseconds` (500) |
| `src/configs/window.config.ts` | Список собираемых окон (`day`, `hour`), шаг в миллисекундах, `MILLISECONDS_PER_DAY`, `getWindowMilliseconds` |
| `src/utils/report.utils.ts` | `reportAppEvent` / `reportAppError` — обёртки над Pino |
| `src/utils/collector-telegram-format.utils.ts` | Форматирование Telegram-сообщений: стартовое, полный отчёт; `MAX_TELEGRAM_ERROR_LINES = 20` |
| `src/types/parser-stats.types.ts` | Типы `CollectorStats`, `ParserStats` для агрегированной статистики прогона |
| `src/types/collector-entry.types.ts` | Тип `CollectorEntry` (`collect: () => Promise<CollectorResult>`, `statKey`) |
| `src/types/collector-telegram-format.types.ts` | Тип `ParserStartTelegramMessageArgs` |
| `src/types/cryptoquant-plan.types.ts` | Тип `CryptoQuantPlanConfig` — конфигурация плана CryptoQuant |
| `src/collectors/shared.types.ts` | Типы `PaginationParams` (`from`/`to` опциональны), `CollectorResult`, `TimeBounds`, `ErrorResponseLike`, `HistoryTable`, `WindowContext`, `CreateCollectorArgs`, `FetchPagesBackwardArgs` (`maxTime: number`), `FetchPagesForwardArgs` |
| `src/collectors/shared.ts` | Общие утилиты сборщиков: `createCollector` (фабрика — инкапсулирует перебор окон, выбор стратегии backward/forward, try/catch и пагинацию); внутренние: `sleep`, `DELAY_MILLISECONDS` (500), `DEFAULT_PAGE_LIMIT` (10000), `fetchPagesBackward` (начальная загрузка — от now назад), `fetchPagesForward` (инкрементальная — от max(time) вперёд), `MAX_RETRY_ATTEMPT_COUNT` (3), `RATE_LIMIT_RETRY_MULTIPLIER` (3), `isRetryableError`, `isRateLimitError`, `handlePageError`, `fetchWithRetry`, `getTimeBounds`, `parseTimeField`, `formatTimestampForApi`, `addWindowStep` |
| `src/collectors/collect-mvrv.ts` | Обёртка над `createCollector` для MVRV (`getMarketValueToRealizedValue`) |
| `src/collectors/collect-stablecoin-supply-ratio.ts` | Обёртка над `createCollector` для SSR (`getStablecoinSupplyRatio`) |
| `src/collectors/collect-sopr.ts` | Обёртка над `createCollector` для SOPR (`getSpentOutputProfitRatio`) |
| `src/collectors/collect-sopr-ratio.ts` | Обёртка над `createCollector` для SOPR Ratio (`getSpentOutputProfitRatioRatio`) |
| `src/collectors/collect-realized-price.ts` | Обёртка над `createCollector` для Realized Price (`getRealizedPrice`) |
| `src/collectors/collect-utxo-realized-price-age-distribution.ts` | Обёртка над `createCollector` для UTXO RP Age Distribution (`getUnspentTransactionOutputRealizedPriceAgeDistribution`); `extractBuckets` извлекает числовые поля в JSONB |
| `src/database/connection.ts` | Drizzle + postgres.js подключение (`database`, `queryClient`) |
| `src/database/schema.ts` | Drizzle-схема 6 таблиц с составным PK `window+time` (`time` — `bigint`, Unix ms); фактическая DDL в БД — `database/partitioned-schema.sql`, `PARTITION BY LIST (window)` на `day`, `hour` |
| `src/database/init-schema.ts` | Применение `database/partitioned-schema.sql` через postgres.js (переменные `POSTGRES_*` из `.env`) |
| `src/database/setup.ts` | Скрипт настройки PostgreSQL (создание БД, пользователя, выдача прав на существующие и будущие объекты схемы) |
| `database/partitioned-schema.sql` | DDL «с нуля»: `DROP` + `CREATE` 6 таблиц с партициями по `day` и `hour` |
| `drizzle.config.ts` | Конфиг Drizzle Kit: только схема `./src/database/schema.ts` |

## Точки входа

- `yarn dev` / `yarn start` — `src/cryptoquantParserNode.ts` — основной процесс сбора данных

## Code Style

- Prettier: одинарные кавычки, trailing commas, 100 символов, 2 пробела
- ESLint: `@typescript-eslint/recommended`, неиспользуемые args с `_` разрешены

## Метрики

6 метрик BTC (on-chain), каждая в двух окнах (`day`, `hour`):

| Метрика | Collector | SDK-метод | Таблица |
|---------|-----------|-----------|---------|
| MVRV | `collectMvrv` | `getMarketValueToRealizedValue` | `mvrv_history` |
| Stablecoin Supply Ratio | `collectStablecoinSupplyRatio` | `getStablecoinSupplyRatio` | `stablecoin_supply_ratio_history` |
| SOPR | `collectSopr` | `getSpentOutputProfitRatio` | `sopr_history` |
| SOPR Ratio | `collectSoprRatio` | `getSpentOutputProfitRatioRatio` | `sopr_ratio_history` |
| Realized Price | `collectRealizedPrice` | `getRealizedPrice` | `realized_price_history` |
| UTXO RP Age Distribution | `collectUtxoRealizedPriceAgeDistribution` | `getUnspentTransactionOutputRealizedPriceAgeDistribution` | `utxo_realized_price_age_distribution_history` |

## Архитектура сборщиков

Все 6 сборщиков используют фабрику `createCollector` из `shared.ts`:
1. Для каждого окна (`day`, `hour`) получает `max(time)` из таблицы
2. Если данных нет — **backward** загрузка: от текущего момента назад (`fetchPagesBackward`), API сам определяет глубину
3. Если данные есть — **forward** загрузка: от `max(time)` вперёд (`fetchPagesForward`)
4. Каждая страница — до `DEFAULT_PAGE_LIMIT` (10000) записей, последовательно с `fetchWithRetry` (до 3 попыток, exponential backoff)
5. Вставляет записи через `onConflictDoNothing`
