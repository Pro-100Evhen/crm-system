# 06. Модулі та екрани

Опис бізнес-модулів з точки зору фронтенду: маршрути, ключові файли, поведінка.

## Auth (`features/auth`)

| Маршрут     | Компонент      |
| ----------- | -------------- |
| `/login`    | `Login.tsx`    |
| `/register` | `Register.tsx` |

Після успішного логіну — редірект на `/` (`Home`), далі користувач переходить у свою роль через навігацію.

## Home (`features/home`)

| Маршрут | Компонент  |
| ------- | ---------- |
| `/`     | `Home.tsx` |

Точка входу після авторизації; посилання на адмін/викладач/комунікацію залежно від ролі. Вибір модуля логується (`scope: Home`).

**Сповіщення:** `NotificationsPanel` на Home і в адмін-header — єдиний API `/api/notifications` (`useNotificationsPanel`, `useUserNotifications`).

## Admin (`features/admin`)

**Корінь:** lazy `Admin.tsx` → `AdminLayout` + вкладені `<Routes>`.

| URL                 | Статус | UI                                                         |
| ------------------- | ------ | ---------------------------------------------------------- |
| `/admin/dashboard`  | ✅     | `Dashboard` + `mapAdminDashboardData`                      |
| `/admin/profit`     | ✅     | `ProfitPage`, симуляція з занять, breakdown по групах      |
| `/admin/attendance` | ✅     | `AttendancePage`, KPI, графік, алерти, журнали (read-only) |
| `/admin/teachers`   | ✅     | `TeachersTab`, `useAdminTeachers`                          |
| `/admin/students`   | ✅     | `StudentsPage`                                             |
| `/admin/groups`     | ✅     | `GroupsPage`, `GroupFormModal`                             |
| `/admin/schedule`   | ✅     | `AdminSchedulePage` → `ScheduleTab`                        |
| `/admin/logs`       | ✅     | `ActivityLogsTab`, `useActivityLogs`                       |
| `/admin/settings`   | ✅     | `SettingsPage`, profile zod                                |

**Відвідуваність:** `AttendancePage` — `GET /api/admin/analytics/attendance` (KPI, series, alerts, breakdown за період). Scope-фільтри: група / викладач / **шаблон курсу** (`lessons.course_id`, не `group_course_id`). Алерти фільтруються по тому ж scope. Журнали — `GET /api/lessons` (`attendance_journal.filled/expected`). Заповнення — `/teacher/schedule`.

**Групи:** `useGroupLessonPlanning` + спільний `LessonFormModal` — планування занять для активної групи без переходу в календар. Прогрес курсу read-only, оновлюється на бекенді після змін занять.

**Дашборд:** періоди (тиждень / місяць / рік) — `dashboardPeriodStats.ts`. Картка «Прибуток» і графік — симуляція з завершених занять (`DashboardService` + `LessonSettlementCalculator`). Відвідуваність з API відповідає `attendance_records` на бекенді.

**Дані:** `useAdminStats` + `useAdminTeachers` на рівні `Admin.tsx` — один loading state для layout.

## Teacher (`features/teacher`)

**Корінь:** lazy `TeacherHub.tsx` → `TeacherLayout` + вкладені `<Routes>` (`TeacherRoutes.tsx`).

| URL                 | Компонент                                                             |
| ------------------- | --------------------------------------------------------------------- |
| `/teacher`          | `TeacherSchedulePage` — розклад, віджет «Найближчі 3 заняття», журнал |
| `/teacher/groups`   | `Teacher.tsx` — групи, оцінки                                         |
| `/teacher/schedule` | редірект → `/teacher`                                                 |
| `/teacher/settings` | `SettingsPage` — профіль і пароль                                     |
| `/teacher/notes`    | заглушка (roadmap)                                                    |

**Layout:** `TeacherLayout` — sidebar (розклад, групи), глобальний navbar (сповіщення, мова, тема, профіль, чати, нотатки). Доступ — `requiredRoles: ['teacher']` у `App.tsx`.

API: `api/teacher.ts`, hooks `useTeacherDashboardGroups`, `useTeacherLessons`.

Журнал: пагінація offset (3 / 1 / 10 / 100), фільтри група/дата, відвідуваність `present|late|absent|excused`, оцінка 0–12.

## Schedule (`features/schedule`)

Спільний модуль для адміна та викладача.

**Ключові компоненти:**

- `ScheduleTab` — календар (react-big-calendar), CRUD, bulk
- `ScheduleSearchFilters` — група, викладач, текстовий пошук
- `ScheduleWorkloadPanel` — навантаження (синхрон з фільтром викладача)
- `SalaryCalculatorModal` — preview ЗП
- `TeacherJournalSection` / `AttendanceJournalModal` — журнал викладача
- `LessonFormModal` — форма з `lessonSchema.ts`
- `scheduleGroupOptions.ts` — у календарі `pending` групи disabled у селекті

**Статуси уроку:** `scheduled`, `in_progress`, `completed`, `cancelled` — скасовані не входять у workload/ЗП.

**Кеш:** `scheduleQueryKeys.ts`, мутації в `useLessonMutations.ts` — після змін інвалідуються lessons + admin (прогрес груп).

**Dev-логи (Vite terminal):** scope `Groups` — планування з `/admin/groups`; `Schedule` — метадані груп у календарі; `Profit` — помилки завантаження `/admin/profit` (`VITE_CRM_TERMINAL_LOGS`).

## Communication (`features/communication`)

| URL                      | Компонент  |
| ------------------------ | ---------- |
| `/communication/chats`   | `ChatPage` |
| `/communication/friends` | `Friends`  |

**Hub:** `CommunicationHub.tsx` + `CommunicationLayout`.

**Real-time:** Echo у `lib/echo.ts`; без Reverb — оновлення вручну / refetch.

**API:** `api/chat.ts` — чати, повідомлення, реакції, друзі, mute, leave/join.

## Зв’язок модулів

```mermaid
flowchart LR
  subgraph admin
    A[Admin.tsx]
    AS[AdminSchedulePage]
  end
  subgraph schedule
    ST[ScheduleTab]
  end
  subgraph teacher
    TS[TeacherSchedulePage]
  end
  A --> AS --> ST
  TS --> ST
```

## Відомі прогалини (прод roadmap)

Див. кореневий README «Відомі обмеження»:

- i18n підписів графіків дашборду — частково хардкод (місяці за замовчуванням).

При додаванні фічі — оновіть цей файл.

## Наступний крок

→ [07-development-workflow.md](./07-development-workflow.md)
