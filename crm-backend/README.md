# CRM Backend (Laravel API)

JSON API для React SPA (`crm-frontend`). Backend **не містить UI**: немає `resources/js`, Vite, Inertia чи Breeze. Усі екрани — у фронтенді; тут лише маршрути сесії (Sanctum SPA), REST API, черги, Reverb і Telegram.

---

## Архітектура

```
React SPA (:5173)
    │  cookies + X-XSRF-TOKEN
    ▼
GET  /sanctum/csrf-cookie
POST /login | /register | /logout
GET  /api/*
    ▼
Laravel 12 + Sanctum (statefulApi) + MySQL
```

| Шар | Каталог | Призначення |
| --- | ------- | ----------- |
| HTTP (JSON) | `app/Http/Controllers/Api/` | Тонкі контролери API |
| HTTP (сесія) | `app/Http/Controllers/Auth/` | Login / register / logout для SPA |
| Валідація | `app/Http/Requests/` | Form requests за доменами |
| Відповіді | `app/Http/Resources/` | Серіалізація JSON |
| Логіка | `app/Services/` | Бізнес-правила (schedule, chat, registration, …) |
| Авторизація | `app/Policies/` | Gate / policy на моделях |

Маршрути:

- **`routes/api.php`** — основний API (`/api/...`)
- **`routes/web.php`** — health, Sanctum broadcast, підключення `auth.php`
- **`routes/auth.php`** — POST-маршрути сесії для SPA (без HTML-сторінок)

---

## Web-маршрути (без префікса `/api`)

Використовуються React-клієнтом з `withCredentials: true`. Перед першим POST — `GET /sanctum/csrf-cookie`.

| Метод | Шлях | Опис |
| ----- | ---- | ---- |
| GET | `/` | `{ "status": "ok", "message": "CRM API" }` |
| GET | `/up` | Healthcheck Laravel |
| GET | `/sanctum/csrf-cookie` | CSRF-токен для SPA |
| POST | `/login` | Вхід (204 No Content) |
| POST | `/register` | Публічна реєстрація (204) |
| POST | `/logout` | Вихід (auth, 204) |
| POST | `/forgot-password` | Надіслати лист скидання пароля (204) |
| POST | `/reset-password` | Встановити новий пароль за токеном (204) |

> **Верифікація email** — запланована через **React + API** (окремі ендпоінти в `routes/api.php`), не через Breeze/Inertia. Legacy GET `/verify-email` та Inertia-сторінки видалені.

Профіль, пароль, аватар — лише через API:

| Метод | Шлях |
| ----- | ---- |
| GET | `/api/user` |
| GET/PUT | `/api/profile/data` |
| PUT | `/api/profile/password` |
| POST/DELETE | `/api/profile/avatar` |

Повний перелік ендпоінтів — у кореневому [README.md](../README.md#api-основні-ендпоінти) та `routes/api.php`.

---

## Оточення

Шаблони: `.env.example`, `.env.testing.example`.

| Змінна | Призначення |
| ------ | ----------- |
| `SESSION_DOMAIN` | `localhost` для cookie SPA |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173`, … |
| `FRONTEND_URL` | CORS origins (через `config/cors.php`) |
| `REGISTRATION_ENABLED` | Публічна реєстрація |
| `QUEUE_CONNECTION` | `database` — потрібен `queue:work` |
| `BROADCAST_CONNECTION` | `reverb` — real-time чат |
| `REVERB_*` | WebSocket (узгодити з `VITE_PUSHER_*` на фронті) |

У `docker-compose.yml` **не задавайте** `DB_DATABASE` / `APP_ENV` для сервісу `backend` — інакше тести можуть зачепити prod БД.

---

## Розробка

### Docker (рекомендовано)

```bash
# з кореня репозиторію
docker compose up -d db backend queue scheduler reverb

docker exec crm_system_backend php artisan migrate
docker exec crm_system_backend php artisan test
docker exec crm_system_backend composer lint
```

### Локально (без Docker)

```bash
cd crm-backend
composer install
cp .env.example .env   # якщо ще немає
php artisan key:generate
php artisan migrate
php artisan serve      # :8000
```

Backend **не потребує** `npm install` — збірки фронта немає.

Скрипт `composer dev` запускає `php artisan serve`, queue і pail (без Vite).

---

## Тести

```bash
# Увесь набір (~290 тестів)
docker exec crm_system_backend php artisan test

# Або через composer
docker exec crm_system_backend composer test

# Окремий клас / файл
docker exec crm_system_backend php artisan test --filter=RegistrationTest
docker exec crm_system_backend php artisan test tests/Feature/Api/ProfileApiTest.php
```

Підготовка `.env.testing` і БД `crm_business_test` — див. кореневий README, розділ «Тести».

Запуск `php artisan test` **на хості** без Docker часто падає (Reverb, права `storage/`). Використовуйте контейнер.

Після `git pull`, якщо login повертає 204, але `GET /api/user` дає **500** — перевірте `php artisan migrate:status` і виконайте `php artisan migrate`.

---

## Форматування (Pint)

```bash
docker exec crm_system_backend composer format   # автофікс
docker exec crm_system_backend composer lint     # перевірка (як у CI)
```

---

## Корисні Artisan-команди

```bash
docker exec crm_system_backend php artisan route:list
docker exec crm_system_backend php artisan config:clear
docker exec crm_system_backend php artisan migrate:fresh --seed
docker exec crm_system_backend php artisan telegram:test
docker exec crm_system_backend php artisan attendance:send-alerts --dry-run
```

---

## Структура `app/` (орієнтир)

| Каталог | Приклади |
| ------- | -------- |
| `Services/ScheduleService.php` | Розклад, bulk-уроки |
| `Services/RegistrationService.php` | Публічна реєстрація |
| `Services/Chat/` | Месенджер |
| `Observers/LessonObserver.php` | Telegram при зміні уроків |
| `Notifications/` | Email + in-app сповіщення |

---

## Пов’язана документація

- [README.md (корінь)](../README.md) — Docker, ролі, модулі, CI
- [crm-frontend/onboarding/05-api-and-auth.md](../crm-frontend/onboarding/05-api-and-auth.md) — клієнтська авторизація
