# 01. Огляд проєкту

## Що це за система

**CRM для навчального бізнесу** — веб-застосунок для керування:

- студентами та групами;
- викладачами та навантаженням;
- розкладом занять і журналом відвідуваності;
- внутрішніми чатами (real-time через Laravel Reverb);
- Telegram-сповіщеннями (уроки, відвідуваність).

Фронтенд — **SPA** (Single Page Application). Бекенд — **Laravel 11 API** з **Sanctum** (cookie-based сесія для браузера).

## Монорепозиторій

```
crm-system/                    # корінь репо
├── README.md                  # повна документація стеку (Docker, API, модулі)
├── docker-compose.yml
├── init.sh                    # перший запуск усієї системи
├── crm-backend/               # Laravel API, БД, queue, Reverb
└── crm-frontend/              # ← ви тут (React + Vite)
    ├── doc/                   # onboarding фронтенду
    ├── src/
    ├── tests/unit/
    └── public/locales/        # i18n (uk, en)
```

Фронтенд **не** містить бізнес-логіки БД — лише UI, валідація форм (zod) і виклики API.

## Архітектура на високому рівні

```
┌─────────────┐   HTTP + cookies    ┌──────────────────┐
│ React SPA   │ ◄──────────────────►│ Laravel API      │
│ :5173       │   Sanctum           │ :8000            │
└──────┬──────┘                     └────────┬─────────┘
       │ ws                                 │ MySQL
       ▼                                    ▼
┌─────────────┐                     queue / scheduler
│ Reverb      │                     (Telegram, jobs)
│ :8080       │
└─────────────┘
```

## Ролі користувачів

| Роль           | Типовий вхід | Основні екрани                                                 |
| -------------- | ------------ | -------------------------------------------------------------- |
| **admin**      | `/admin`     | Дашборд, викладачі, студенти, розклад, логи, налаштування      |
| **teacher**    | `/teacher`   | Групи, оцінки, `/teacher/schedule` — журнал і майбутні заняття |
| Будь-який auth | `/`          | Home, `/communication/*` — чати та друзі                       |

Авторизація на маршрутах: `ProtectedRoute` + `requiredRoles` у `src/app/App.tsx`.

## Технологічний стек (фронтенд)

| Технологія               | Версія / примітка                |
| ------------------------ | -------------------------------- |
| React                    | 19                               |
| TypeScript               | strict                           |
| Vite                     | rolldown-vite                    |
| React Router             | 7                                |
| TanStack Query           | 5 — кеш API (admin, schedule, …) |
| axios                    | Sanctum SPA, `withCredentials`   |
| react-hook-form + zod    | форми                            |
| i18next                  | `public/locales/{uk,en}/`        |
| Tailwind CSS             | 4                                |
| Laravel Echo + Pusher-js | чат real-time                    |
| Vitest                   | юніт-тести в `tests/unit/`       |

## Джерела правди для даних

- **Відвідуваність** — єдина таблиця `attendance_records` (журнал по уроках). Legacy `attendances` видалено.
- **Розклад** — `lessons`; скасовані не входять у навантаження/ЗП.
- **Сесія** — cookies + `XSRF-TOKEN` (див. [05-api-and-auth.md](./05-api-and-auth.md)).

## Наступний крок

→ [02-getting-started.md](./02-getting-started.md) — запуск середовища.
