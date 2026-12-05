# 02. Запуск середовища

## Вимоги

### Варіант A: повний стек у Docker (рекомендовано для онбордингу)

- Docker + Docker Compose
- Користувач у групі `docker` (без `sudo` для команд compose)

### Варіант B: лише фронтенд локально

- **Node.js** 20+ (LTS)
- **npm** 10+
- Запущений **crm-backend** (API на `http://localhost:8000`) — окремо або через Docker

---

## Варіант A: Docker (весь CRM)

З **кореня** репозиторію (`crm-system/`):

```bash
chmod +x init.sh
./init.sh
```

Скрипт створює `.env` для backend/frontend, збирає контейнери, мігрує БД, seed.

| Сервіс             | URL / порт            |
| ------------------ | --------------------- |
| Frontend           | http://localhost:5173 |
| API                | http://localhost:8000 |
| Reverb (WebSocket) | ws://localhost:8080   |
| MySQL з хоста      | `localhost:3308`      |

Перевірка API:

```bash
curl http://localhost:8000/up
```

Типові команди:

```bash
docker compose up -d
docker compose down
docker logs -f crm_system_frontend
docker exec crm_system_backend php artisan migrate
docker exec crm_system_backend php artisan test
```

> **Важливо:** не задавайте `DB_DATABASE` у `environment` сервісу `backend` у `docker-compose.yml` для dev — інакше `php artisan test` може зачепити prod БД. Деталі — кореневий [README.md](../../README.md).

Після зміни `package-lock.json` фронта:

```bash
docker compose up -d --build frontend
```

---

## Варіант B: фронтенд локально

```bash
cd crm-frontend
npm install
cp .env.example .env
```

### `.env` (мінімум)

```env
VITE_API_BASE_URL=http://localhost:8000

VITE_PUSHER_APP_KEY=crm_chat_key
VITE_PUSHER_APP_CLUSTER=mt1
VITE_PUSHER_HOST=127.0.0.1
VITE_PUSHER_PORT=8080
VITE_PUSHER_SCHEME=http
```

Значення `VITE_PUSHER_*` мають узгоджуватись з `REVERB_*` / `VITE_REVERB_*` у `crm-backend/.env`. Для чату в Docker потрібен контейнер `reverb`.

Запуск:

```bash
npm run dev
```

`npm run dev` запускає Vite і **structured JSON logs** у терміналі (HTTP, SQL, доменні події). Деталі: [09-structured-logging.md](./09-structured-logging.md).

Відкрийте http://localhost:5173 (або порт з виводу Vite).

---

## npm-скрипти

| Команда              | Призначення                            |
| -------------------- | -------------------------------------- |
| `npm run dev`        | Dev-сервер з HMR                       |
| `npm run build`      | `tsc -b` + production bundle → `dist/` |
| `npm run preview`    | Перегляд зібраного `dist/`             |
| `npm run lint`       | ESLint                                 |
| `npm test`           | Vitest, одноразовий прогін             |
| `npm run test:watch` | Vitest у watch-режимі                  |

---

## Чеклист після першого запуску

- [ ] Відкривається `/login`
- [ ] `GET /sanctum/csrf-cookie` не падає (Network tab)
- [ ] Логін під admin/teacher з seed БД працює
- [ ] Після логіну редірект на відповідну роль (`/admin`, `/teacher`)
- [ ] Перемикач мови (TranslateBtn) працює
- [ ] `npm run build` проходить без помилок
- [ ] `npm test` — усі тести зелені

### Типові облікові записи

Після `migrate --seed` на бекенді — див. `crm-backend/database/seeders` або README бекенду. Якщо seed не запускали — створіть користувача через `/register` і призначте роль у БД/адмінці.

---

## IDE

- **Alias `@/`** → `src/` (Vite + `tsconfig.app.json`)
- Рекомендовані розширення: ESLint, Tailwind CSS IntelliSense

---

## Наступний крок

→ [03-architecture.md](./03-architecture.md)
