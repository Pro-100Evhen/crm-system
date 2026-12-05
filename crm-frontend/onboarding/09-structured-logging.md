# 09. Structured logging (термінал IDE)

У dev-режимі CRM пише **структуровані JSON-логи** в термінал IDE — один рядок на подію. Формат однаковий для бекенду та фронтенду:

```text
info: {"app":"crm-backend","env":"local","timestamp":"...","uuid":"...","level":"info","name":"api request","source":"backend","data":{...}}
info: {"app":"crm-frontend","env":"development","timestamp":"...","uuid":"...","level":"info","name":"http response","source":"frontend","scope":"Http","data":{...}}
```

---

## Як увімкнути

### Локальний фронт (`npm run dev`)

Скрипт `scripts/dev-with-logs.mjs` запускає **Vite** і **tail логів бекенду** в одному терміналі.

```bash
cd crm-frontend
npm run dev
```

Паралельно має працювати API (Docker або `php artisan serve` на `:8000`).

### Змінні середовища (`crm-frontend/.env`)

| Змінна                   | За замовч. | Опис                                                         |
| ------------------------ | ---------- | ------------------------------------------------------------ |
| `VITE_CRM_LOGS`          | увімкнено  | Глобальний вимикач логів фронтенду                           |
| `VITE_CRM_TERMINAL_LOGS` | увімкнено  | Надсилання подій у термінал через Vite plugin (`/__crm_log`) |
| `VITE_CRM_BROWSER_LOGS`  | вимкнено   | Дублювати ті самі рядки в DevTools Console                   |

```env
# VITE_CRM_LOGS=false
# VITE_CRM_TERMINAL_LOGS=false
# VITE_CRM_BROWSER_LOGS=true
```

### Бекенд

Логи API і SQL автоматично в **`local` / `development` / `testing`** або коли `APP_DEBUG=true`:

| Подія      | `name`        | Де                                      |
| ---------- | ------------- | --------------------------------------- |
| HTTP-запит | `api request` | `DevStructuredRequestLogger` middleware |
| SQL        | `db query`    | `AppServiceProvider` (DB listener)      |
| Бізнес-дія | довільне ім’я | `StructuredLog::domain()` у сервісах    |

---

## Шари логування

```
┌─────────────────────────────────────────────────────────────┐
│  IDE terminal (npm run dev)                                  │
│  ├── backend tail (docker logs / artisan serve stdout)       │
│  └── frontend events via vite-plugin-terminal-logger         │
└─────────────────────────────────────────────────────────────┘
         ▲                              ▲
         │                              │
  StructuredLog::write()         createLogger(scope).info()
  (crm-backend)                  + httpLogger interceptors
                                 (crm-frontend)
```

### Фронтенд — HTTP

`src/lib/http/httpLogger.ts` — axios interceptors для **кожного** API-запиту/відповіді (`http request`, `http response`, `http error`).

### Фронтенд — доменні події

`createLogger(scope)` з `src/lib/logger.ts`:

```ts
import { createLogger } from '@/lib/logger';

const notesLog = createLogger('AdminNotes');

notesLog.info('note created', { noteId: 42, type: 'reminder' });
```

Додавайте лог у **hooks** і **mutation onSuccess**, не в JSX.

### Бекенд — доменні події

```php
use App\Support\StructuredLog;

StructuredLog::domain('admin note created', [
    'noteId' => $note->id,
    'actorId' => $actor->id,
]);
```

---

## Scopes і сервіси (довідник)

### Frontend scopes

| Scope           | Файл / hook                                          | Що логує                      |
| --------------- | ---------------------------------------------------- | ----------------------------- |
| `App`           | `main.tsx`                                           | Старт SPA                     |
| `Route`         | `RouteTransition.tsx`                                | Зміна маршруту                |
| `Http`          | `httpLogger.ts`                                      | Усі API-виклики               |
| `Global`        | `globalErrorHandlers.ts`                             | Необроблені помилки           |
| `Admin`         | `Admin.tsx`                                          | Вкладки адмін-layout          |
| `Dashboard`     | `useDashboardPage.ts`                                | Таб аналітики, період графіка |
| `Profit`        | `useProfitPage.ts`                                   | Симуляція прибутку            |
| `Schedule`      | `ScheduleTab`, `useScheduleTab`                      | Заняття, фільтри              |
| `Groups`        | `useGroupLessonPlanning.ts`                          | Планування занять групи       |
| `GroupRoster`   | `useGroupManagement.ts`, `GroupRosterManagement.tsx` | Roster CRUD, кабінет студента |
| `AdminNotes`    | `useAdminNotesPage.ts`                               | CRUD нотаток                  |
| `Notifications` | `useNotificationsPanel.ts`                           | Відкриття, mark all read      |
| `Home`          | `Home.tsx`                                           | Вибір модуля на головній      |

### Backend domain events

| `name`                                                      | Сервіс                         |
| ----------------------------------------------------------- | ------------------------------ |
| `admin note created/updated/deleted`                        | `AdminNoteService`             |
| `admin note notifications sent`                             | `AdminNoteNotificationService` |
| `notification marked read`, `notifications marked all read` | `UserNotificationService`      |
| `group student updated/transferred/archived`                | `GroupRosterService`           |
| `group waitlist added/removed/enrolled`                     | `GroupRosterService`           |
| `group bulk monthly fee updated`                            | `GroupRosterService`           |

---

## Додати лог для нової фічі

1. **API-only зміна** — достатньо middleware + SQL listener (автоматично).
2. **Нова UI-дія** (форма, модалка, toggle):
   - створіть `const log = createLogger('MyFeature')` поруч із hook;
   - `log.info('short action name', { relevantIds })` у handler / `onSuccess`;
   - не логуйте паролі, токени, PII без потреби.
3. **Нова бізнес-операція на бекенді** — `StructuredLog::domain()` після успішного commit у сервісі.
4. Оновіть таблицю scopes у цьому файлі.

---

## Production

У production structured logs **не** пишуться в stdout бекенду (окрім `APP_DEBUG`). Фронтенд у prod логує лише `warn` / `error` у console, якщо увімкнено `VITE_CRM_BROWSER_LOGS`.

---

## Наступний крок

→ [08-deploy.md](./08-deploy.md) (production build)
