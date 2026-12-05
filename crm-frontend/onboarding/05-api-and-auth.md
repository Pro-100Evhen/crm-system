# 05. API, авторизація та безпека

## Базовий клієнт

`src/lib/http/client.ts`:

| Параметр          | Значення                                                                   |
| ----------------- | -------------------------------------------------------------------------- |
| `baseURL`         | `config/env.ts` → `VITE_API_BASE_URL` (за замовч. `http://localhost:8000`) |
| `withCredentials` | `true` — cookies Sanctum                                                   |
| Заголовки         | `Accept`, `Content-Type: application/json`                                 |

Auth (сесія): `src/lib/http/auth.ts` — не змішуйте з доменним `api/*`.

## Sanctum SPA flow

1. Перед `login` / `register`: `GET /sanctum/csrf-cookie`.
2. Браузер зберігає `XSRF-TOKEN` у cookie.
3. Interceptor додає `X-XSRF-TOKEN` до mutating-запитів.
4. При **419** (CSRF expired): один auto-retry після повторного csrf-cookie.

Методи:

| Метод              | HTTP | Шлях        |
| ------------------ | ---- | ----------- |
| `register`         | POST | `/register` |
| `login`            | POST | `/login`    |
| `logout`           | POST | `/logout`   |
| `fetchCurrentUser` | GET  | `/api/user` |

`fetchCurrentUser`: `401` — нормальний стан «не залогінений», не throw у провайдері.

## AuthContext

`src/context/AuthContext.tsx`:

- при mount — `fetchCurrentUser`;
- експортує `user`, `isAuthenticated`, `login`, `logout`, `register`;
- `user.roles` — для `ProtectedRoute` (`admin` | `teacher`).

## Доменні API (`src/api/`)

### Admin — `admin.ts`

| Метод  | Шлях                         |
| ------ | ---------------------------- |
| GET    | `/api/admin/stats`           |
| GET    | `/api/admin/users`           |
| GET    | `/api/admin/logs?page=N`     |
| POST   | `/api/admin/users`           |
| PUT    | `/api/admin/users/{id}/role` |
| DELETE | `/api/admin/users/{id}`      |

### Profile — `profile.ts`

| Метод | Шлях                    |
| ----- | ----------------------- |
| PUT   | `/api/profile/data`     |
| PUT   | `/api/profile/password` |

### Schedule — `schedule.ts`

| Метод               | Шлях                                                              |
| ------------------- | ----------------------------------------------------------------- |
| GET                 | `/api/lessons` (query: `from`, `to`, `group_id`, `teacher_id`, …) |
| GET/POST/PUT/DELETE | `/api/lessons`, `/api/lessons/{id}`                               |
| POST                | `/api/lessons/bulk`, `/api/lessons/bulk/preview`                  |
| GET                 | `/api/courses`, `/api/teacher/groups`, `/api/admin/users`         |
| GET                 | `/api/admin/schedule/workload`                                    |
| GET                 | `/api/admin/schedule/salary-preview`                              |
| POST                | attendance bulk (teacher journal)                                 |

### Students — `students.ts`

| Метод | Шлях                           |
| ----- | ------------------------------ |
| GET   | `/api/students`                |
| GET   | lifecycle / деталі (див. файл) |

### Teacher — `teacher.ts`

| Метод | Шлях                                                       |
| ----- | ---------------------------------------------------------- |
| GET   | `/api/teacher/groups`                                      |
| PATCH | `/api/teacher/groups/{groupId}/students/{studentId}/grade` |
| GET   | journal / lessons (див. файл)                              |

### Chat — `chat.ts`

| Метод    | Шлях                                                            |
| -------- | --------------------------------------------------------------- |
| GET/POST | `/api/chats`, messages, participants                            |
| GET/POST | `/api/friends`, `/api/friends/pending`, `/api/friends/discover` |
| POST     | `/api/friends/request`, `/api/friends/accept`                   |

Повний список ендпоінтів бекенду — кореневий [README.md](../../README.md#api-основні-ендпоінти).

## WebSocket (Reverb)

`src/lib/echo.ts` читає `VITE_PUSHER_*` з `config/env.ts`. Ключ має збігатися з `REVERB_APP_KEY` на бекенді.

Якщо чат «мертвий»:

- контейнер `reverb` запущений;
- `VITE_PUSHER_HOST` доступний з браузера (у Docker часто `127.0.0.1`, не ім’я сервісу).

## Вимоги до бекенду (production)

- CORS: origin фронта + `supports_credentials`;
- `SANCTUM_STATEFUL_DOMAINS` містить host фронта;
- `SESSION_DOMAIN` / cookie secure flags для HTTPS;
- CSRF cookie встановлюється на `/sanctum/csrf-cookie`.

## Типові коди відповіді

| Код | Що робить фронт                   |
| --- | --------------------------------- |
| 401 | редірект на login / скидання user |
| 403 | повідомлення або `skip403Notify`  |
| 419 | retry CSRF (interceptor)          |
| 422 | `errors/` → поля форми            |

## Наступний крок

→ [06-modules.md](./06-modules.md)
