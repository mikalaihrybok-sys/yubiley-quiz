# Семейная викторина — Юбилей

Праздничная командная викторина на **Next.js (App Router) + Tailwind**, с хранением состояния в **Upstash Redis / Vercel KV**. Без вебсокетов: клиенты опрашивают API раз в **1,5 с**.

## Страницы

| Путь | Назначение |
|------|------------|
| `/` | Стартовый экран со ссылками |
| `/play` | Игроки: имя, выбор из 4 команд, ответы |
| `/host` | Пульт ведущего (PIN) |
| `/screen` | Большой экран: вопрос, QR, таймер, рейтинг |

## Локальный запуск

```bash
npm install
cp .env.example .env.local
npm run dev
```

Без Redis приложение работает на in-memory хранилище (удобно для проверки на одном процессе). Для продакшена Redis обязателен.

Откройте:

- игроки — http://localhost:3000/play  
- экран — http://localhost:3000/screen  
- ведущий — http://localhost:3000/host (PIN по умолчанию `1234`)

## Вопросы

Файл [`questions.json`](./questions.json) в корне проекта:

```json
{
  "rounds": [
    {
      "id": "main",
      "name": "Раунд 1",
      "questions": [
        {
          "id": "q1",
          "type": "choice",
          "text": "Текст вопроса",
          "options": ["A", "B", "C", "D"],
          "correct": "B",
          "points": 1000,
          "timeLimit": 30,
          "image": "/optional.jpg"
        }
      ]
    }
  ]
}
```

Типы: `choice` | `truefalse` | `number`.  
Для `number` можно задать `tolerance`. Картинки кладите в `public/`.

**Очки:** за верный ответ начисляется доля от `points` — чем быстрее, тем больше (минимум около 40% к концу таймера).

## Переменные окружения

| Переменная | Описание |
|------------|----------|
| `KV_REST_API_URL` | URL REST API Upstash / Vercel KV |
| `KV_REST_API_TOKEN` | Токен REST API |
| `UPSTASH_REDIS_REST_URL` | Альтернатива URL |
| `UPSTASH_REDIS_REST_TOKEN` | Альтернатива токена |
| `HOST_PIN` | PIN для `/host` |
| `HOST_SESSION_SECRET` | Секрет подписи cookie-сессии ведущего |
| `HOST_SESSION_TTL_HOURS` | Срок жизни сессии ведущего в часах (по умолчанию 12) |
| `NEXT_PUBLIC_APP_URL` | Публичный URL сайта (для QR на `/screen`) |

## Деплой на Vercel (пошагово)

### 1. Репозиторий

Залейте проект на GitHub / GitLab / Bitbucket.

### 2. Upstash Redis

1. Зайдите на [upstash.com](https://upstash.com) (или создайте KV из панели Vercel).  
2. Создайте базу Redis (регион ближе к Vercel).  
3. Скопируйте **REST URL** и **REST TOKEN**.

### 3. Проект на Vercel

1. [vercel.com/new](https://vercel.com/new) → Import репозитория.  
2. Framework Preset: **Next.js** (определится сам).  
3. В **Environment Variables** добавьте:

```
KV_REST_API_URL=https://xxxx.upstash.io
KV_REST_API_TOKEN=AXxxxx
HOST_PIN=ваш_секретный_пин
HOST_SESSION_SECRET=случайная-длинная-строка
HOST_SESSION_TTL_HOURS=24
NEXT_PUBLIC_APP_URL=https://ваш-проект.vercel.app
```

4. Deploy.

### 4. Через Vercel Marketplace (KV)

Можно в проекте Vercel: **Storage → Create → Upstash Redis / KV**, подключить к проекту — переменные `KV_REST_API_*` подставятся сами. Добавьте вручную `HOST_PIN` и `NEXT_PUBLIC_APP_URL`, затем Redeploy.

### 5. Проверка на празднике

1. Телевизор / проектор: `/screen`  
2. Телефоны гостей: QR → `/play`  
3. Планшет ведущего: `/host` + PIN  
4. «Следующий вопрос» → гости отвечают → «Показать ответ» → снова «Следующий вопрос»  
5. При необходимости корректируйте баллы кнопками ±100  

## Стек

- Next.js App Router, React, TypeScript, Tailwind CSS v4  
- `@upstash/redis`  
- `qrcode.react`  
- Polling 1500 ms (`POLL_INTERVAL_MS` в `src/lib/types.ts`)
