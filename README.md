# iTHUM MVP

Закрытая профессиональная сеть IT-специалистов на доверии.

## Архитектура

Всё на Firebase:
- **Frontend**: React + TypeScript + Vite → Firebase Hosting
- **Backend**: Firebase Firestore
- **Bot**: Telegraf → Firebase Cloud Functions (Gen2)
- **Auth**: Telegram Mini App
- **CI/CD**: GitHub Actions

## Окружения

| Окружение | Firebase Project | Web App URL | Ветка |
|-----------|-----------------|-------------|-------|
| Dev | ithum-app-poc-01-dev | https://ithum-app-poc-01-dev.web.app | `develop` |
| Prod | ithum-mvp01-prod | https://ithum-mvp01-prod.web.app | `main` |

## Структура

```
app-poc-01/
├── src/                    # React приложение
│   ├── components/         # UI компоненты
│   ├── pages/              # Страницы
│   ├── hooks/              # React hooks (auth)
│   ├── services/           # Firebase сервисы
│   ├── types/              # TypeScript типы
│   └── utils/              # Утилиты (markdown)
├── functions/              # Firebase Cloud Functions (бот)
│   ├── index.js            # Bot webhook handler
│   └── package.json
├── bot/                    # Локальная разработка бота (polling)
├── .github/workflows/      # GitHub Actions
│   ├── deploy.yml          # Frontend deploy
│   ├── deploy-bot.yml      # Functions deploy
│   └── firestore.yml       # Firestore rules deploy
├── firebase.json           # Firebase конфиг
├── firestore.rules         # Security rules
└── .firebaserc             # Firebase project aliases
```

## Настройка

### 1. Firebase Projects

Создайте 2 проекта в [Firebase Console](https://console.firebase.google.com):
- `ithum-app-poc-01-dev` (development)
- `ithum-mvp01-prod` (production)

Для каждого проекта:
1. Включите Firestore Database
2. Включите Firebase Hosting
3. Сгенерируйте Service Account Key

### 2. Telegram Bots

Создайте 2 бота через [@BotFather](https://t.me/BotFather):
- `@ithum_dev_bot` (development)
- `@ithumbot` (production)

### 3. Firebase Secrets (для бота)

Установите секреты для Cloud Functions:
```bash
# Dev
firebase functions:secrets:set BOT_TOKEN --project ithum-app-poc-01-dev

# Prod
firebase functions:secrets:set BOT_TOKEN --project ithum-mvp01-prod
```

### 4. GitHub Secrets

В репозитории Settings → Secrets → Actions:

**Dev окружение:**
```
DEV_FIREBASE_API_KEY
DEV_FIREBASE_AUTH_DOMAIN
DEV_FIREBASE_PROJECT_ID
DEV_FIREBASE_STORAGE_BUCKET
DEV_FIREBASE_MESSAGING_SENDER_ID
DEV_FIREBASE_APP_ID
DEV_FIREBASE_SERVICE_ACCOUNT    # Firebase Service Account JSON
DEV_FIREBASE_TOKEN              # firebase login:ci
DEV_TELEGRAM_BOT_USERNAME
```

**Prod окружение (те же с префиксом PROD_)**

### 5. Локальная разработка

**Frontend:**
```bash
npm install
cp .env.example .env  # заполнить значения
npm run dev
```

**Bot (polling mode для локальной разработки):**
```bash
cd bot
npm install
cp .env.example .env  # заполнить BOT_TOKEN, MINI_APP_URL
# Положить serviceAccountKey.json
npm run dev
```

## CI/CD Pipeline

### Frontend (Firebase Hosting)
```
PR → build → preview deploy (dev)
develop → build → deploy to dev
main → build → deploy to prod
```

### Bot (Cloud Functions)
```
develop + functions/** → deploy functions to dev
main + functions/** → deploy functions to prod
```

### Firestore Rules
```
develop + firestore.* → deploy rules to dev
main + firestore.* → deploy rules to prod
```

## После первого деплоя Functions

Нужно один раз вызвать setWebhook для настройки Telegram webhook:
```bash
curl https://europe-west1-PROJECT_ID.cloudfunctions.net/setWebhook
```

## Ручной деплой

```bash
# Frontend + Rules
firebase use dev
npm run build
firebase deploy --only hosting,firestore

# Functions (бот)
firebase deploy --only functions --project ithum-app-poc-01-dev
```

## Функционал MVP

- [x] Вход через Telegram Mini App
- [x] Регистрация по инвайту
- [x] Профили с markdown резюме
- [x] Ограниченные инвайты (3 штуки)
- [x] Цепочка доверия (кто кого пригласил)
- [x] Публичные профили (имя/компания скрыты для гостей)
- [x] Кнопка "Написать в Telegram" только для участников

## Ограничения Markdown

Разрешено:
- Заголовки h1-h3
- Жирный и курсив
- Списки (маркированные и нумерованные)
- Ссылки
- Inline код

Запрещено:
- Блоки кода
- Изображения
- Таблицы
- Цитаты
- Заголовки h4+
