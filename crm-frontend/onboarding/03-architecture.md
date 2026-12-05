# 03. Архітектура фронтенду

## Принципи

1. **SPA** — один HTML, маршрутизація на клієнті (React Router).
2. **Сервер — джерело правди** — стан БД лише через Laravel API.
3. **Шари** — UI не викликає `axios` напряму; HTTP у `api/*`, кеш у `hooks/queries/*`.
4. **Feature-first** — бізнес-екрани в `features/<domain>/`, спільне — в `components/`, `layouts/`.

## Data flow

```
┌──────────────┐     useQuery / mutation     ┌─────────────┐
│  Component   │ ───────────────────────────►│ hooks/      │
│  (feature)   │                             │ queries     │
└──────┬───────┘                             └──────┬──────┘
       │ props / local UI state                      │
       │                                             ▼
       │                                      ┌─────────────┐
       │                                      │ api/*.ts    │
       │                                      └──────┬──────┘
       │                                             │
       ▼                                             ▼
┌──────────────┐                             ┌─────────────┐
│ authStore    │◄── lib/http/auth.ts ────────│ lib/http/   │
│ (Zustand)    │                             │ client.ts   │
└──────────────┘                             └──────┬──────┘
                                                    │
                                                    ▼
                                            Laravel API + cookies
```

**Помилки API:** `errors/` (`parseApiError`, `getApiErrorMessage`) — єдиний спосіб показати текст з `422` / `403` / мережі.

## Структура `src/`

| Каталог            | Призначення                                                 |
| ------------------ | ----------------------------------------------------------- |
| `app/`             | `App.tsx` — кореневі маршрути, lazy-сторінки                |
| `config/`          | `env.ts` (`import.meta.env`), `queryClient.ts`              |
| `lib/http/`        | axios + interceptors (CSRF, 401, 419 retry)                 |
| `lib/http/auth.ts` | login, logout, register, `fetchCurrentUser`                 |
| `lib/echo.ts`      | Laravel Echo → Reverb                                       |
| `api/`             | Тонкі функції HTTP по доменах                               |
| `errors/`          | Парсинг і типи помилок                                      |
| `hooks/queries/`   | TanStack Query: admin, schedule, students, teacher          |
| `hooks/ui/`        | UI-хуки без API (напр. компенсація scrollbar у модалках)    |
| `features/`        | Домени: auth, home, admin, teacher, schedule, communication |
| `components/`      | Спільні: `ProtectedRoute`, `RouteFallback`, `ui/*`          |
| `layouts/`         | `CommunicationLayout` та ін.                                |
| `stores/`          | Zustand: auth, preferences (theme), assistant               |
| `context/`         | Re-exports з `stores/` (зворотна сумісність)                |
| `types/`           | Спільні TS-типи                                             |
| `utils/`           | Чисті функції (без React)                                   |
| `i18n/`            | Ініціалізація i18next                                       |
| `styles/`          | Глобальні стилі                                             |

## Маршрутизація

Файл: `src/app/App.tsx`.

| Шлях                            | Захист                       | Завантаження                |
| ------------------------------- | ---------------------------- | --------------------------- |
| `/login`, `/register`           | публічні                     | eager                       |
| `/`                             | `ProtectedRoute`             | eager (`Home`)              |
| `/communication/*`              | auth                         | **lazy** `CommunicationHub` |
| `/admin/*`                      | `requiredRoles: ['admin']`   | **lazy** `Admin`            |
| `/teacher`, `/teacher/schedule` | `requiredRoles: ['teacher']` | **lazy**                    |

Вкладені маршрути:

- **Admin** (`features/admin/pages/Admin.tsx`): `/admin/dashboard`, `teachers`, `students`, `schedule`, `logs`, `settings`.
- **Communication** (`CommunicationHub.tsx`): `/communication/chats`, `/communication/friends`.

`ProtectedRoute` перевіряє `isAuthenticated` і опційно `user.roles` (Spatie Permission).

## Code splitting

Великі модулі підвантажуються через `React.lazy` + `Suspense` + `RouteFallback` — окремі chunks після `npm run build`, головний bundle менший.

## TanStack Query

- Глобальний клієнт: `config/queryClient.ts`, провайдер у `main.tsx`.
- Ключі кешу: `adminQueryKeys.ts`, `scheduleQueryKeys.ts` — інвалідація після мутацій розкладу.
- Приклад: `useAdminStats` — спільний кеш для `Admin` dashboard і `AdminStats`.

## Real-time (чат)

`lib/echo.ts` підключається до Reverb (`VITE_PUSHER_*`). Підписки на канали — у компонентах communication; без запущеного Reverb чат працює лише через polling/refresh.

## i18n

Файли перекладів: `public/locales/{uk,en}/translation.json`. Ініціалізація: `src/i18n/`. Нові рядки UI — обидві мови (де можливо).

## Тести (архітектурно)

Юніт-тести **не** в `src/`, а в `tests/unit/` — дзеркало доменів:

```
tests/unit/
├── errors/
├── admin/
├── schedule/
├── communication/
├── workload/
├── hooks/
└── api/
```

Запуск: `npm test` (Vitest, `include` у `vite.config.ts`).

## Наступний крок

→ [04-codebase-guide.md](./04-codebase-guide.md) — правила розміщення коду.
