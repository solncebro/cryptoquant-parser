# CryptoQuant Parser

Сборщик on-chain метрик CryptoQuant для BTC с хранением в PostgreSQL.

Собирает 6 метрик в двух временных окнах (`day`, `hour`), инкрементально дописывая новые данные при каждом запуске.

## Требования

- **Node.js** >= 16
- **Yarn 4** (включён в репозитории, `corepack enable` активирует нужную версию)
- **PostgreSQL** >= 14 (партиционирование `PARTITION BY LIST`)
- **API-ключ CryptoQuant** — получить на [cryptoquant.com](https://cryptoquant.com)
- **`@solncebro/cryptoquant-sdk`** — npm-пакет

## Установка

```bash
# 1. Клонировать репозиторий
git clone <repo-url>
cd cryptoquant-parser

# 2. Включить Corepack (если ещё не включён) и установить зависимости
corepack enable
yarn install
```

## Настройка окружения

Скопировать `.env.example` в `.env` и заполнить значения:

```bash
cp .env.example .env
```

### Обязательные переменные

| Переменная | Описание |
|------------|----------|
| `CRYPTOQUANT_API_KEY` | API-ключ CryptoQuant |
| `POSTGRES_HOST` | Хост PostgreSQL |
| `POSTGRES_PORT` | Порт PostgreSQL (по умолчанию `5432`) |
| `POSTGRES_USER` | Пользователь PostgreSQL |
| `POSTGRES_PASSWORD` | Пароль PostgreSQL |
| `POSTGRES_DATABASE` | Имя базы данных |

### Опциональные переменные

| Переменная | Описание |
|------------|----------|
| `TELEGRAM_BOT_TOKEN` | Токен Telegram-бота для отчётов |
| `TELEGRAM_REPORT_CHAT_ID` | ID чата/канала для отчётов |
| `BETTERSTACK_TOKEN` | Токен Logtail/Better Stack |
| `BETTERSTACK_ENDPOINT` | Хост или URL ingest для Logtail (транспорт подключается только при наличии обоих: token + endpoint) |

## Настройка базы данных

### 1. Сборка проекта

Скрипты БД запускаются из скомпилированного кода:

```bash
yarn build
```

### 2. Создание БД и пользователя

Скрипт выполняет `psql` через `sudo -u postgres`, поэтому нужны права sudo:

```bash
yarn database:setup
```

Что делает:
- Создаёт базу данных (имя из `POSTGRES_DATABASE`)
- Создаёт пользователя (из `POSTGRES_USER` / `POSTGRES_PASSWORD`)
- Выдаёт права на схему `public` и все текущие/будущие таблицы и последовательности

### 3. Создание таблиц

```bash
yarn database:init
```

Применяет `database/partitioned-schema.sql` — создаёт 6 таблиц с партициями по `day` и `hour`.

**Внимание:** скрипт выполняет `DROP TABLE ... CASCADE` перед созданием. Все существующие данные в этих таблицах будут удалены.

## Запуск

### Разработка

```bash
yarn dev
```

Запускает `src/cryptoquantParserNode.ts` через `tsx` без компиляции.

### Production

```bash
yarn build
yarn start
```

## Что происходит при запуске

1. Проверяется подключение к PostgreSQL
2. Последовательно запускаются 6 сборщиков метрик
3. Каждый сборщик для каждого окна (`day`, `hour`):
   - Определяет `max(time)` в таблице
   - Если данных нет — загружает от текущего момента назад (backward)
   - Если данные есть — дозагружает от `max(time)` вперёд (forward)
   - Вставляет записи в БД (`ON CONFLICT DO NOTHING`)
4. Формируется итоговый отчёт (лог + Telegram, если настроен)
5. Процесс завершается

## Собираемые метрики

| Метрика | Таблица |
|---------|---------|
| MVRV (Market Value to Realized Value) | `mvrv_history` |
| Stablecoin Supply Ratio | `stablecoin_supply_ratio_history` |
| SOPR (Spent Output Profit Ratio) | `sopr_history` |
| SOPR Ratio | `sopr_ratio_history` |
| Realized Price | `realized_price_history` |
| UTXO Realized Price Age Distribution | `utxo_realized_price_age_distribution_history` |

Каждая таблица партиционирована по `window` (`day`, `hour`) с составным первичным ключом `(window, time)`.

## Деплой на сервер

Скрипт **`deploy` в `package.json` захардкожен** под конкретный хост и путь: `ssh root@209.38.110.21`, каталог на сервере `/opt/cryptoquant-parser`, набор файлов для `rsync`. Перед использованием отредактируйте команду `deploy` под свой сервер, пользователя SSH и пути.

### Быстрый деплой (одна команда)

```bash
yarn deploy
```

Эта команда выполняет:
1. Линтинг (`eslint`)
2. Сборку TypeScript в `dist/`
3. Копирование на сервер через `rsync` (`.env`, `.yarnrc.yml`, `database/`, `drizzle.config.ts`, `dist/`, `package.json`, `yarn.lock`)
4. На сервере: `yarn install --immutable`

### Первичная настройка на сервере

```bash
# 1. Задеплоить файлы с локальной машины
yarn deploy

# 2. Подключиться к серверу
ssh root@<server-ip>
cd /opt/cryptoquant-parser

# 3. Создать БД и пользователя
yarn database:setup

# 4. Создать таблицы
yarn database:init

# 5. Запустить сбор данных
yarn start
```

### Повторный деплой

При последующих деплоях `database:setup` и `database:init` не нужны, если вы не меняли DDL в `database/partitioned-schema.sql`:

```bash
yarn deploy
ssh root@<server-ip> 'cd /opt/cryptoquant-parser && yarn start'
```

Если вы **изменили** `database/partitioned-schema.sql` и готовы пересоздать таблицы (данные в них будут потеряны):

```bash
yarn deploy
ssh root@<server-ip> 'cd /opt/cryptoquant-parser && yarn database:init && yarn start'
```

## Cron

```bash
(crontab -l 2>/dev/null; echo "15 1 * * * cd /opt/cryptoquant-parser && /usr/bin/node dist/cryptoquantParserNode.js >> /var/log/cryptoquant-parser.log 2>&1") | crontab -
```

## Команды

| Команда | Описание |
|---------|----------|
| `yarn dev` | Запуск в режиме разработки (tsx) |
| `yarn build` | Линтинг + компиляция TypeScript |
| `yarn start` | Запуск скомпилированного кода |
| `yarn lint` | Проверка ESLint |
| `yarn format` | Форматирование Prettier |
| `yarn format:check` | Проверка форматирования |
| `yarn database:setup` | Создание БД и пользователя |
| `yarn database:init` | Создание таблиц (с удалением существующих) |
| `yarn deploy` | Сборка + rsync на сервер + `yarn install --immutable` (параметры сервера править вручную) |

## Логирование

- **stdout** — через `pino-pretty` (в dev)
- **Файл** — `logs/output.logs`
- **Better Stack** — при наличии `BETTERSTACK_TOKEN` и `BETTERSTACK_ENDPOINT`
