# WB Tariffs Service

Сервис для сбора тарифов на коробки с Wildberries API и синхронизации в Google Sheets.

## Возможности

- Автоматический сбор тарифов с WB API по расписанию
- Сохранение данных в PostgreSQL
- Синхронизация тарифов в Google Sheets
- Мок-режим для разработки без API ключа WB

## Требования

- Docker и Docker Compose
- Google Cloud сервисный аккаунт (для синхронизации с Google Sheets)
- API токен Wildberries (опционально, есть мок-режим)

## Быстрый старт

### 1. Клонируйте репозиторий

```bash
git clone <repository-url>
cd btlz-wb-test
```

### 2. Создайте файл `.env`

```bash
cp example.env .env
```

### 3. Настройте переменные окружения

Отредактируйте `.env`:

```env
# PostgreSQL (можно оставить по умолчанию)
POSTGRES_PORT=5432
POSTGRES_DB=postgres
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# Порт приложения
APP_PORT=5001

# WB API (оставьте как есть для мок-режима)
WB_API_TOKEN=your_wb_api_token_here

# Google Sheets (обязательно для синхронизации)
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----\n"

# Расписание (cron, опционально)
TARIFFS_CRON=0 * * * *      # каждый час
SHEETS_SYNC_CRON=*/5 * * * * # каждые 5 минут
```

### 4. Запустите

```bash
docker compose up -d
```

Готово! Приложение автоматически:
- Применит миграции БД
- Запустит сбор тарифов
- Начнёт синхронизацию в Google Sheets

## Настройка Google Sheets

### Создание сервисного аккаунта

1. Откройте [Google Cloud Console](https://console.cloud.google.com/)
2. Создайте проект или выберите существующий
3. Включите Google Sheets API:
   - APIs & Services → Enable APIs → Google Sheets API → Enable
4. Создайте сервисный аккаунт:
   - APIs & Services → Credentials → Create Credentials → Service Account
   - Укажите имя и создайте
5. Создайте ключ:
   - Откройте созданный сервисный аккаунт
   - Keys → Add Key → Create new key → JSON
   - Скачайте JSON файл

### Получение GOOGLE_PRIVATE_KEY

Из скачанного JSON файла извлеките ключ:

```bash
cat your-service-account.json | jq -r '.private_key'
```

Скопируйте результат в `.env` в переменную `GOOGLE_PRIVATE_KEY`, обернув в кавычки.

### Добавление таблицы для синхронизации

1. Создайте Google Таблицу
2. Поделитесь с сервисным аккаунтом:
   - Откройте таблицу → Поделиться
   - Добавьте email сервисного аккаунта (`GOOGLE_SERVICE_ACCOUNT_EMAIL`)
   - Выберите роль "Редактор"
3. Скопируйте ID таблицы из URL:
   ```
   https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}/edit
   ```
4. Добавьте ID в файл `src/postgres/seeds/spreadsheets.js`:
   ```javascript
   export async function seed(knex) {
       await knex("spreadsheets")
           .insert([
               { spreadsheet_id: "ваш_spreadsheet_id" },
               { spreadsheet_id: "ещё_один_spreadsheet_id" },
           ])
           .onConflict(["spreadsheet_id"])
           .ignore();
   }
   ```
5. Перезапустите приложение:
   ```bash
   docker compose up --build -d
   ```

После синхронизации в таблице появится лист `stocks_coefs` с тарифами.

## Настройка Wildberries API

1. Получите API токен в личном кабинете WB
2. Укажите в `.env`:
   ```env
   WB_API_TOKEN=ваш_реальный_токен
   ```
3. Перезапустите:
   ```bash
   docker compose restart app
   ```

Без токена (или с `WB_API_TOKEN=your_wb_api_token_here`) работает мок-режим с тестовыми данными.

## Команды

### Docker

```bash
# Запуск
docker compose up -d

# Остановка
docker compose down

# Пересборка после изменений
docker compose up --build -d

# Логи приложения
docker compose logs app -f

# Логи всех сервисов
docker compose logs -f
```

### База данных

```bash
# Подключение к PostgreSQL
docker exec -it postgres psql -U postgres -d postgres

# Просмотр тарифов
docker exec -it postgres psql -U postgres -d postgres -c "SELECT * FROM box_tariffs;"

# Просмотр таблиц для синхронизации
docker exec -it postgres psql -U postgres -d postgres -c "SELECT * FROM spreadsheets;"
```

### Разработка

```bash
# Установка зависимостей
npm install

# Запуск PostgreSQL
docker compose up postgres -d

# Запуск в dev-режиме (hot-reload)
npm run dev

# Миграции
npm run knex:dev -- migrate:latest

# Сиды
npm run knex:dev -- seed:run

# Сборка
npm run build

# Проверка типов
npm run tsc:check
```

## Структура проекта

```
src/
├── app.ts                      # Точка входа
├── config/
│   └── env/env.ts              # Конфигурация окружения
├── postgres/
│   ├── knex.ts                 # Подключение к БД
│   ├── migrations/             # Миграции
│   └── seeds/                  # Сиды
├── scheduler/
│   └── scheduler.ts            # Планировщик задач
└── services/
    ├── google-sheets/          # Синхронизация с Google Sheets
    ├── tariffs/                # Работа с тарифами
    └── wb-api/                 # Клиент WB API
```

## Переменные окружения

| Переменная | Обязательная | По умолчанию | Описание |
|------------|--------------|--------------|----------|
| `POSTGRES_HOST` | Нет | - | Хост PostgreSQL |
| `POSTGRES_PORT` | Да | - | Порт PostgreSQL |
| `POSTGRES_DB` | Да | - | Имя базы данных |
| `POSTGRES_USER` | Да | - | Пользователь БД |
| `POSTGRES_PASSWORD` | Да | - | Пароль БД |
| `APP_PORT` | Нет | - | Порт приложения |
| `WB_API_TOKEN` | Нет | `your_wb_api_token_here` | Токен WB API (мок если не указан) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Да | - | Email сервисного аккаунта |
| `GOOGLE_PRIVATE_KEY` | Да | - | Приватный ключ сервисного аккаунта |
| `TARIFFS_CRON` | Нет | `0 * * * *` | Расписание сбора тарифов |
| `SHEETS_SYNC_CRON` | Нет | `*/5 * * * *` | Расписание синхронизации |