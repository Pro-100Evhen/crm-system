# 04. Гайд по кодовій базі

Правила для щоденної розробки: куди класти код, як імпортувати, чого уникати.

## Alias `@/`

Усі імпорти з `src/` — через `@/`:

```ts
import { api } from '@/lib/http/client';
import { getApiErrorMessage } from '@/errors';
import ScheduleTab from '@/features/schedule/components/ScheduleTab';
```

Налаштування: `vite.config.ts`, `tsconfig.app.json`.

## Шари та залежності

```
app, features  →  hooks, api, context, components, layouts
hooks          →  api, errors, config, lib/logger
api            →  lib/http/client, types
utils, errors  →  (мінімум залежностей)
lib/logger.ts  →  structured dev logs (`createLogger`)
```

**Заборонено (антипатерн):**

- `api.get` / `axios` у JSX-компонентах;
- імпорт `features/admin` у `features/teacher` (циклічні зв’язки між доменами);
- бізнес-логіка БД на фронті (лише відображення + zod для форм).

**Дозволено:**

- чисті функції в `features/<domain>/lib/` (напр. `mapAdminDashboardData`, `dashboardPeriodStats`);
- zod-схеми в `features/<domain>/schemas/`.

## Куди класти новий код

| Задача                   | Куди                                                            |
| ------------------------ | --------------------------------------------------------------- |
| Новий екран адміна       | `features/admin/pages/` або `components/` + route у `Admin.tsx` |
| Новий API-виклик         | `src/api/<domain>.ts`                                           |
| Кеш / refetch            | `hooks/queries/use*.ts` + keys у `*QueryKeys.ts`                |
| Форма з валідацією       | `react-hook-form` + zod у `features/.../schemas/`               |
| Спільна кнопка / модалка | `components/` або `components/ui/`                              |
| Парсинг помилки          | `errors/`                                                       |
| Утиліта без React        | `utils/` або `features/<domain>/lib/`                           |

## Feature-модулі

```
features/
├── auth/components/       Login, Register
├── home/pages/            Home
├── admin/
│   ├── pages/             Admin, SettingsPage, StudentsPage, AdminSchedulePage
│   ├── components/        TeachersTab, Dashboard, ActivityLogsTab, …
│   ├── lib/               mapAdminDashboardData, dashboardPeriodStats
│   └── schemas/           profileSchemas
├── teacher/pages/         Teacher, TeacherSchedulePage
├── schedule/components/   ScheduleTab, календар, журнал, модалки
├── schedule/schemas/      lessonSchema
└── communication/         чати, друзі, Echo-підписки
```

**Schedule** використовується і в адмінці (`AdminSchedulePage`), і у викладача (`TeacherSchedulePage`) — спільні компоненти в `features/schedule/`, не дублюйте календар.

## HTTP-модулі `api/`

| Файл          | Відповідальність                           |
| ------------- | ------------------------------------------ |
| `admin.ts`    | stats, users CRUD, logs                    |
| `profile.ts`  | профіль і пароль поточного користувача     |
| `schedule.ts` | lessons, courses, workload, salary preview |
| `students.ts` | список студентів, lifecycle                |
| `teacher.ts`  | групи викладача, оцінки                    |
| `chat.ts`     | чати, повідомлення, друзі                  |

Staff CRUD — **тільки** `admin.ts`, не `profile.ts`.

## Hooks

| Hook                                | Призначення                 |
| ----------------------------------- | --------------------------- |
| `useAdminStats`                     | Дашборд + картки            |
| `useAdminTeachers`                  | Список викладачів з групами |
| `useActivityLogs`                   | Логи з пагінацією           |
| `useLessons` / `useLessonMutations` | Розклад                     |
| `useTeacherWorkload`                | Панель навантаження         |
| `useStudents`                       | Студенти                    |
| `useTeacherDashboardGroups`         | Групи на панелі викладача   |

Новий запит з кешем — додайте key у відповідний `*QueryKeys.ts` і інвалідуйте після mutation.

## Помилки та UX

```ts
import { getApiErrorMessage } from '@/errors';

try {
  await updateLesson(id, payload);
} catch (e) {
  toast.error(getApiErrorMessage(e, t('Schedule.saveError')));
}
```

403 у чаті інколи з `skip403Notify` на рівні запиту — не дублюйте глобальні нотифікації.

## Стилі

- Tailwind 4, utility-класи в JSX.
- Темна адмін-тема: `bg-[#0f172a]`, власні радіуси в layout — дотримуйтесь існуючих патернів у `AdminLayout`.

## Безпека для агентів / CI

У кореневій папці `agent-security-rules/` (див. також `AGENTS.md`): не читати реальні `.env`, не витікати секрети в документацію. Для онбордингу використовуйте `.env.example`.

## Чеклист перед PR (фронт)

- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Нові рядки UI — `uk` + `en` (якщо стосується користувача)
- [ ] API-виклик у `api/`, не в компоненті
- [ ] Немає `console.log` у прод-коді (лише обґрунтований `console.error` у catch)

## Наступний крок

→ [05-api-and-auth.md](./05-api-and-auth.md)
