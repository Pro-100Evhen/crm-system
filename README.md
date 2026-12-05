# CRM для навчального бізнесу

Dockerized CRM: **Laravel 12** (API) + **React** (SPA). Система веде студентів, групи, викладачів, розклад занять, журнал відвідуваності, внутрішні чати та Telegram-сповіщення.

---

## Зміст

1. [Архітектура](#архітектура)
2. [Швидкий старт](#швидкий-старт)
3. [Docker: сервіси та команди](#docker-сервіси-та-команди)
4. [Оточення (.env)](#оточення-env)
5. [Ролі та інтерфейс](#ролі-та-інтерфейс)
6. [Функціонал по модулях](#функціонал-по-модулях)
7. [API (основні ендпоінти)](#api-основні-ендпоінти)
8. [Тести](#тести)
9. [CI / GitHub Actions](#ci--github-actions)
10. [Розробка та збірка](#розробка-та-збірка)
11. [Усунення несправностей](#усунення-несправностей)
12. [Відомі обмеження](#відомі-обмеження)

---

## Архітектура

```
┌─────────────┐     HTTP + cookies      ┌──────────────────┐
│  React SPA  │ ◄──────────────────────►│  Laravel API     │
│  :5173      │     Sanctum SPA         │  :8000           │
└──────┬──────┘                         └────────┬─────────┘
       │ ws (Reverb)                             │ MySQL :3308
       ▼                                         ▼
┌─────────────┐                         ┌──────────────────┐
│  Reverb     │                         │  queue /         │
│  :8080      │                         │  scheduler       │
└─────────────┘                         └──────────────────┘
```

| Каталог              | Призначення                                     |
| -------------------- | ----------------------------------------------- |
| `crm-backend/`       | API-only Laravel (без Inertia/Vite): маршрути, сервіси, міграції |
| `crm-frontend/`      | SPA (Vite, React, TanStack Query)               |
| `docker-compose.yml` | Оркестрація контейнерів                         |
| `init.sh`            | Перший запуск: `.env`, build, migrate, seed     |

**Ключові таблиці:** `users`, `groups`, `students`, `courses`, `group_courses`, `lessons`, `attendance_records`, `chats`, `messages`, `jobs`.

> Стара таблиця `attendances` **не використовується** для дашборду та Telegram-алертів. Джерело правди — `attendance_records` + `lessons`.

---

## Швидкий старт

```bash
git clone git@github.com:andrey918002/crm-system.git
cd crm-system
chmod +x init.sh
./init.sh
```

Вимоги: Docker, користувач у групі `docker` (без `sudo`).

Після `init.sh`:

| Сервіс             | URL                   |
| ------------------ | --------------------- |
| Frontend           | http://localhost:5173 |
| API                | http://localhost:8000 |
| Reverb (WebSocket) | ws://localhost:8080   |
| MySQL (з хоста)    | `localhost:3308`      |

Перевірка API: `curl http://localhost:8000/up` або `curl http://localhost:8000/` (JSON `{ "status": "ok" }`).

---

## Docker: сервіси та команди

| Сервіс    | Контейнер              | Команда / порт        |
| --------- | ---------------------- | --------------------- |
| API       | `crm_system_backend`   | http://localhost:8000 |
| Frontend  | `crm_system_frontend`  | http://localhost:5173 |
| Reverb    | `crm_system_reverb`    | ws://localhost:8080   |
| Queue     | `crm_system_queue`     | `queue:work`          |
| Scheduler | `crm_system_scheduler` | `schedule:work`       |
| MySQL     | `crm_system_db`        | localhost:3308        |

### Запуск і зупинка

```bash
# Усі сервіси
docker compose up -d

# Мінімум для розкладу + Telegram
docker compose up -d db backend queue scheduler reverb frontend

# Зупинка
docker compose down

# Зупинка + видалення томів (БД + node_modules фронта)
docker compose down -v
```

### Shell і логи

```bash
docker exec -it crm_system_backend sh
docker logs -f crm_system_backend
docker logs -f crm_system_frontend
docker logs -f crm_system_reverb
docker logs -f crm_system_queue
docker logs -f crm_system_scheduler
docker logs -f crm_system_db
```

### Artisan (типові)

```bash
docker exec crm_system_backend php artisan migrate
docker exec crm_system_backend php artisan migrate:fresh --seed
docker exec crm_system_backend php artisan config:clear
docker exec crm_system_backend php artisan route:clear
docker exec crm_system_backend php artisan cache:clear
```

### Фронтенд: том `node_modules`

Залежності зберігаються в Docker-томі `frontend_node_modules`, не в папці на хості. Після зміни `package-lock.json`:

```bash
docker compose up -d --build frontend
# або
docker volume rm crm-system_frontend_node_modules
docker compose up -d frontend
```

### Важливо для тестів

У `docker-compose.yml` **не задавайте** `DB_DATABASE` / `APP_ENV` в `environment` сервісу `backend` — інакше `php artisan test` може зробити `migrate:fresh` на робочій БД `crm_business`. Ім'я БД для тестів — з `phpunit.xml` / `.env.testing`.

---

## Оточення (.env)

Шаблони: `crm-backend/.env.example`, `crm-frontend/.env.example`, `crm-backend/.env.testing.example`.

### Backend (основне)

| Змінна                     | Призначення                                  |
| -------------------------- | -------------------------------------------- |
| `APP_KEY`                  | Ключ Laravel (генерується `init.sh`)         |
| `DB_*`                     | MySQL (`DB_HOST=db` у Docker)                |
| `SESSION_DOMAIN`           | `localhost` для SPA                          |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173`                             |
| `FRONTEND_URL`             | `http://localhost:5173`                      |
| `QUEUE_CONNECTION`         | `database` — потрібен контейнер `queue`      |
| `BROADCAST_CONNECTION`     | `reverb` — чат у реальному часі              |
| `REVERB_HOST`              | `localhost` (для браузера)                   |
| `REVERB_SERVER_HOST`       | `0.0.0.0` (всередині контейнера)             |
| `REVERB_PORT`              | `8080`                                       |
| `TELEGRAM_BOT_TOKEN`       | Бот від [@BotFather](https://t.me/BotFather) |
| `TELEGRAM_CHAT_ID`         | Fallback-чат для сповіщень                   |
| `REGISTRATION_ENABLED`     | Публічна реєстрація (`true` / `false`; за замовч. увімкнено в `local`/`testing`) |

### Відвідуваність (Telegram)

```env
ATTENDANCE_ALERT_DELAY_MINUTES=30
ATTENDANCE_LATE_MODES=today,consecutive,systematic
ATTENDANCE_CONSECUTIVE_ABSENT_COUNT=2
ATTENDANCE_CONSECUTIVE_LATE_COUNT=2
ATTENDANCE_SYSTEMATIC_LATE_THRESHOLD=3
ATTENDANCE_SYSTEMATIC_LATE_DAYS=30
```

Окремі чати: `groups.telegram_chat_id`, `users.telegram_chat_id`.

### Frontend

| Змінна              | Призначення                                                   |
| ------------------- | ------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `http://localhost:8000`                                       |
| `VITE_ENABLE_REGISTER` | Публічна реєстрація на фронті (`true` / `false`; у dev увімкнено за замовч.) |
| `VITE_PUSHER_*`     | Параметри WebSocket / Echo (узгодити з `REVERB_*` на backend) |

Після зміни `REVERB_*` або `VITE_PUSHER_*`:

```bash
docker compose restart frontend reverb
```

> **Безпека:** не комітьте `.env` з реальними токенами. При витоку — `/revoke` у BotFather.

---

## Ролі та інтерфейс

| Роль        | Вхід               | Основні URL                                       |
| ----------- | ------------------ | ------------------------------------------------- |
| **admin**   | Логін → `/admin`   | Дашборд, викладачі, студенти, розклад, логи, чати |
| **teacher** | Логін → `/teacher` | Розклад, журнал відвідуваності, групи             |
| **student** | Логін → `/student` | Кабінет студента                                  |

Авторизація: **Laravel Sanctum** (SPA, cookies). Перед логіном фронт викликає `GET /sanctum/csrf-cookie`, запити з `withCredentials: true`. HTML-сторінок на backend немає — лише POST `/login`, `/register`, `/logout`.

**Верифікація email** (заплановано): окремі API-ендпоінти + екрани у React, не Breeze/Inertia.

### Публічна реєстрація (Студент / Викладач)

- Сторінка `/register` (увімкнення: `REGISTRATION_ENABLED` на backend, `VITE_ENABLE_REGISTER` на frontend).
- **Студент** — одразу `status=active`, вхід після реєстрації.
- **Викладач** — `status=pending`, обовʼязкове поле «Коментар / досвід»; після submit — екран «Заявку надіслано» без входу.
- Адмін модерує в `/admin/administration/registration-requests` (схвалити / відхилити); адміни отримують in-app + email сповіщення.
- Після схвалення викладач отримує сповіщення + email; при відхиленні можна зареєструватися повторно.
- Блокування входу: `pending` / `rejected` / `inactive` — повідомлення на `/login`.

---

## Функціонал по модулях

### 1. Адмін-дашборд (`/admin/dashboard`)

- Картки: студенти, активні, **прибуток** (симуляція з занять), відвідуваність.
- Графіки за періодами (тиждень / місяць / рік); крива «Прибуток» = дохід − ЗП за завершені заняття.
- Картка **Прибуток** — посилання на `/admin/profit` (у заголовку графіка на дашборді).
- **Відвідуваність** рахується з `attendance_records`: `(present + late) / (present + late + absent)`, `excused` не входить у знаменник.

### 2. Бухгалтерія (`/admin/profit`)

- Доступ лише **admin**.
- Періоди: місяць / квартал / рік / довільний діапазон; графік дохід vs витрати (Recharts).
- **Режим симуляції** (`PROFIT_REVENUE_MODE=simulated`, за замовчуванням):
  - **Дохід** — завершені заняття × частка `tuition_fee` студента (`/ PROFIT_LESSONS_PER_MONTH`).
  - **Витрати (ЗП)** — завершені заняття × `PROFIT_DEFAULT_TEACHER_RATE` (грн за пару).
  - **Оплатили / боржники** — порівняння нарахованого з фактичними `payments` у періоді.
- Деталізація по групах: дохід, ЗП викладача, списки студентів.
- Після підключення платіжки: `PROFIT_REVENUE_MODE=payments`.

### 3. Курси (`/admin/courses`)

Два рівні:

1. **`courses`** — шаблон/каталог (назва, категорія, рівень, код, опис, **`color`**).
2. **`group_courses`** — екземпляр курсу в групі (унікальна пара `group_id` + `course_id`).

- При створенні шаблону можна одразу привʼязати групи (`group_ids[]`); при редагуванні — синхронізація привʼязок (видалення без занять).
- **Видалення шаблону** (`DELETE /api/admin/courses/{id}`) — лише якщо немає занять.
- Категорія та рівень — з довідника або власне значення (creatable select).
- Колір курсу — палітра + HEX; у сидах для кожної групи унікальний колір, відмінний від палітри статусів занять.
- Архівація — **на рівні `group_course`**, не глобального шаблону.
- Індикатор **«готовий до архіву»**: усі заняття завершені (`end_time` у минулому), немає майбутніх `scheduled` / `in_progress`.
- Перед архівацією **скасовані заняття потрібно видалити** (не лише позначити `cancelled`).
- Розклад: спочатку обрати `group_course`, потім додавати заняття (`group_course_id` або `group_id` + `course_id` за наявного звʼязку).
- `GET /api/group-courses` — список курсів груп для розкладу (admin \| teacher).
- `GET /api/courses` — каталог шаблонів (довідник).

### 4. Студенти (`/admin/students`)

- CRUD студентів, прив’язка до груп.
- Lifecycle (статуси воронки) — API `students/{id}/lifecycle`.

### 5. Викладачі та персонал (`/admin/teachers`)

- Список користувачів з ролями, групи викладача.
- Зміна ролей через API (admin).
- **Прогрес курсу** на картці групи — read-only, рахується автоматично (див. §5).

### 6. Групи (`/admin/groups`)

- CRUD груп: назва, викладач, склад студентів, `max_students`, статус набору.
- **`pending`** — неукомплектована (набір триває); **`active`** — набір завершений (повний склад + викладач).
- Кнопка **«Розклад»** на активній групі відкриває модалку планування занять (група/викладач зафіксовані); після збереження залишаєтесь на сторінці груп.
- Для **`pending`** кнопка «Розклад» неактивна.

**Прогрес курсу (`groups.progress`):**

```
round(завершені_нескасовані / усі_нескасовані × 100)
```

- **Завершене** — `end_time` у минулому; **скасовані** не входять у знаменник.
- Перерахунок при створенні, зміні, скасуванні та видаленні заняття (`GroupProgressService` + `ScheduleService`).
- Статус `pending` **не скидає** прогрес (група може тимчасово стати неукомплектованою під час набору).
- Ручне редагування прогресу викладачем **вимкнено**.

### 7. Розклад — адмін (`/admin/schedule`)

**Календар** (react-big-calendar): день / тиждень / місяць / список.

| Можливість                     | Опис                                                              |
| ------------------------------ | ----------------------------------------------------------------- |
| CRUD занять                    | Створення, редагування, видалення                                 |
| Група у формі                  | Лише **`active`** можна обрати; **`pending`** — сірі, disabled    |
| Bulk-генерація                 | Шаблон на кілька дат (preview + create)                           |
| Статуси                        | `scheduled`, `in_progress`, `completed`, `cancelled` (колір у UI) |
| Фільтр **Група**               | `group_id` у запиті `/api/lessons`                                |
| Курс у групі                   | `group_course_id` у `/api/lessons` та body створення заняття      |
| Фільтр **Викладач (календар)** | `teacher_id` — заняття з явним викладачем **або** викладач групи  |
| Точний пошук                   | Місяць, число, день тижня, година (клієнтський фільтр)            |
| Панель **Навантаження**        | Кількість пар за тиждень/місяць (якір — дата календаря)           |
| **Розрахунок ЗП**              | Модалка: викладач, період, ставка (грн), формула `пари × ставка`  |

**Правила підрахунку пар (навантаження / ЗП):**

- 1 запис `lessons` = 1 пара.
- Враховуються **минулі та майбутні** заплановані пари в обраному періоді.
- **Скасовані** (`cancelled`, `is_closed`, легасі `closed`) **не** входять — їхня частка ЗП не нараховується.
- Викладач: `lessons.teacher_id` або, якщо null, `groups.teacher_id`.

Фільтр викладача в панелі навантаження **синхронізований** з фільтром календаря.

Після зміни розкладу статистика оновлюється через React Query (без перезавантаження сторінки).

### 8. Розклад — викладач (`/teacher/schedule`)

- Майбутні заняття.
- **Журнал** — минулі заняття з offset-пагінацією (3 / 1 / 10 / 100), фільтр по групі та даті.
- Відвідуваність: `present`, `late`, `absent`, `excused`; оцінка 0–12 (ціле число).

### 9. Комунікація (`/communication/*`)

- Чати, групові бесіди, друзі, реакції на повідомлення.
- Real-time через **Laravel Reverb** (потрібні `reverb` + `BROADCAST_CONNECTION=reverb`).

### 10. Логи активності (`/admin/logs`)

- Перегляд дій адмінів/системи, очищення старих записів.

### 11. Telegram

#### 9.1. Розклад (уроки)

| Подія           | Повідомлення              |
| --------------- | ------------------------- |
| Створення уроку | «Нове заняття»            |
| Bulk            | «Масове створення занять» |
| Оновлення       | «Заняття оновлено»        |
| Видалення       | «Заняття видалено»        |

Обробка: `SendLessonTelegramNotificationJob` → контейнер **queue**.

```bash
docker exec crm_system_backend php artisan telegram:test
docker exec crm_system_backend php artisan telegram:test --message="Тест"
docker exec crm_system_backend php artisan telegram:test --dry-run
```

#### 9.2. Відвідуваність (журнал)

| UI         | БД        | Алерт |
| ---------- | --------- | ----- |
| Вчасно     | `present` | —     |
| Запізнення | `late`    | так   |
| Не прийшов | `absent`  | так   |
| Поважна    | `excused` | —     |

Автовідправка: **30 хв після кінця останнього уроку дня** (`scheduler` + `attendance:dispatch-if-due`).

```bash
docker exec crm_system_backend php artisan attendance:send-alerts --dry-run
docker exec crm_system_backend php artisan attendance:send-alerts --force
docker compose up -d scheduler
```

### 12. Адмін-модуль «Відвідуваність»

Розділ **Відвідуваність** (`/admin/attendance`) — аналітичний центр для admin: KPI за період, графік, алерти (`AttendanceAnalysisService`), breakdown по групах, read-only перегляд журналів. API: `GET /api/admin/analytics/attendance`. Заповнення журналів — лише викладач на `/teacher/schedule` (`POST /api/teacher/lessons/{id}/attendance`).

---

## API (основні ендпоінти)

Префікс: `/api`. Авторизація: Sanctum + middleware `role:admin|teacher`.

| Метод           | Шлях                                     | Роль           | Опис                                                               |
| --------------- | ---------------------------------------- | -------------- | ------------------------------------------------------------------ |
| GET             | `/lessons`                               | admin, teacher | Список занять (фільтри: `from`, `to`, `group_id`, `teacher_id`, …) |
| POST/PUT/DELETE | `/lessons`                               | admin          | CRUD                                                               |
| POST            | `/lessons/bulk`, `/lessons/bulk/preview` | admin          | Масове створення                                                   |
| GET             | `/admin/schedule/workload`               | admin          | Статистика пар                                                     |
| GET             | `/admin/schedule/salary-preview`         | admin          | Розрахунок ЗП (`rate > 0`)                                         |
| GET             | `/admin/stats`                           | admin          | Дашборд                                                            |
| GET             | `/admin/analytics/attendance`            | admin          | Аналітика відвідуваності (KPI, series, alerts, breakdown)        |
| GET             | `/admin/courses/statistics`              | admin          | Статистика шаблонів і `group_courses`                              |
| GET             | `/admin/courses`                         | admin          | Список шаблонів (`search`, `sort`, `direction`)                  |
| POST            | `/admin/courses`                         | admin          | Створити шаблон (+ опційно `group_ids[]`)                          |
| GET             | `/admin/courses/{id}`                  | admin          | Деталі шаблону + `group_courses`                                   |
| PATCH           | `/admin/courses/{id}`                  | admin          | Редагувати шаблон (+ опційно `group_ids[]`)                        |
| DELETE          | `/admin/courses/{id}`                  | admin          | Видалити шаблон (без занять)                                       |
| GET             | `/admin/group-courses`                   | admin          | Список курсів груп (`group_id`, `course_id`, `archived`, `search`) |
| POST            | `/admin/group-courses`                   | admin          | Привʼязати курс до групи                                           |
| GET             | `/admin/group-courses/{id}`              | admin          | Деталі `group_course` + `completion_status`                        |
| PATCH           | `/admin/group-courses/{id}`              | admin          | Оновити період (`starts_on`, `ends_on`)                            |
| POST            | `/admin/group-courses/{id}/archive`      | admin          | Архівувати (завершений, без скасованих)                            |
| POST            | `/admin/group-courses/{id}/restore`      | admin          | Відновити з архіву                                                 |
| DELETE          | `/admin/group-courses/{id}`              | admin          | Видалити привʼязку (без занять)                                    |
| GET             | `/group-courses`                         | admin, teacher | Курси груп для розкладу (`archived`, `group_id`)                   |
| GET             | `/courses`                               | admin, teacher | Каталог шаблонів курсів                                            |
| GET/POST        | `/students`                              | admin, teacher | Студенти                                                           |
| POST            | `/teacher/lessons/{id}/attendance`       | teacher        | Журнал                                                             |
| GET             | `/chats`, …                              | auth           | Месенджер                                                          |

**Web (без префікса `/api`)** — сесія Sanctum для SPA:

| Метод | Шлях | Опис |
| ----- | ---- | ---- |
| GET | `/sanctum/csrf-cookie` | CSRF перед auth-запитами |
| POST | `/login`, `/logout` | Вхід / вихід (204) |
| POST | `/register` | Публічна реєстрація студента |
| POST | `/forgot-password`, `/reset-password` | Скидання пароля (API-ready, UI на фронті — за потреби) |

Реєстрація та модерація (API):

| Метод | Шлях | Роль | Опис |
| ----- | ---- | ---- | ---- |
| GET | `/api/admin/registration-requests` | admin | Заявки (`pending`) |
| POST | `/api/admin/registration-requests/{id}/approve` | admin | Схвалити |
| POST | `/api/admin/registration-requests/{id}/reject` | admin | Відхилити |

UI адміна: `/admin/administration/registration-requests`.

Детальніше про клієнт: [crm-frontend/onboarding/README.md](crm-frontend/onboarding/README.md) (онбординг), API/auth — [05-api-and-auth.md](crm-frontend/onboarding/05-api-and-auth.md).

#### Курси — деталі для фронтенду

Усі адмін-ендпоінти: префікс `/api`, роль **admin**, формат відповіді `{ status, message?, data }`.

**Шаблони** `GET /api/admin/courses` — `search`, `sort`, `direction`.

**Створення шаблону** `POST /api/admin/courses`:

```json
{
  "name": "Spanish B1",
  "category": "Мови",
  "level": "B1",
  "code": "SPA-B1",
  "description": "опційно",
  "group_ids": [1, 2]
}
```

Обовʼязкові: `name`, `category`, `level`. `group_ids` — опційно, створює `group_courses`.

**Деталі** `GET /api/admin/courses/{id}` — включає `group_courses[]` з `completion_status`.

**Статистика** `GET /api/admin/courses/statistics`:

```json
{
  "templates_total": 10,
  "group_courses_active": 8,
  "group_courses_archived": 2,
  "ready_for_archive": 3
}
```

**Курс у групі** `GET /api/admin/group-courses` — фільтри `group_id`, `course_id`, `archived=1`, `search`.

Елемент `group_courses[]`:

```json
{
  "id": 5,
  "group_id": 1,
  "course_id": 2,
  "starts_on": "2026-01-01",
  "ends_on": null,
  "archived_at": null,
  "completion_status": "in_progress",
  "is_ready_for_archive": false,
  "has_cancelled_lessons": false,
  "lessons_count": 12,
  "group": { "id": 1, "name": "Група A1", "teacher_id": 3 },
  "course": { "id": 2, "name": "English A1", "code": "ENG-A1", "category": "Мови", "level": "A1" }
}
```

`completion_status`: `in_progress` \| `ready_for_archive` \| `has_cancelled_lessons` \| `archived`.

**Архівація** `POST /api/admin/group-courses/{id}/archive` — 422, якщо є скасовані заняття або курс не завершено.

**Розклад** `GET /api/group-courses` (admin \| teacher) — активні курси груп для вибору перед додаванням занять.

**Створення заняття** `POST /api/lessons` — `group_course_id` (рекомендовано) або `group_id` + `course_id` за наявного `group_course`.

**Каталог** `GET /api/courses` — шаблони `{ id, name, code, description, category, level }`.

---

## Тести

### Підготовка

`./init.sh` створює `.env.testing` і БД `crm_business_test` (якщо ще немає).

Вручну:

```bash
docker exec -i crm_system_db mysql -uroot -proot -e \
  "CREATE DATABASE IF NOT EXISTS crm_business_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Якщо в `.env.testing` placeholder для `APP_KEY`:

```bash
docker exec crm_system_backend php artisan key:generate --env=testing
```

### Запуск

```bash
# Увесь набір (~290 тестів)
docker exec crm_system_backend php artisan test

# Реєстрація / модерація
docker exec crm_system_backend php artisan test --filter='RegistrationTest|AccountAccessTest|RegistrationRequestControllerTest|RegistrationNotificationTest'

# Окремий клас
docker exec crm_system_backend php artisan test --filter=TeacherWorkload

# Окремий файл
docker exec crm_system_backend php artisan test tests/Feature/Api/ScheduleTeacherFilterTest.php
```

> Запуск `php artisan test` **на хості** без Docker часто падає (Reverb provider, права на `storage/logs`). Використовуйте контейнер `crm_system_backend`.

### Frontend

```bash
cd crm-frontend && npm test           # Vitest (tests/unit/)
cd crm-frontend && npm run build      # tsc + vite build
```

Онбординг фронтенду: [crm-frontend/onboarding/README.md](crm-frontend/onboarding/README.md).

---

## CI / GitHub Actions

Основна гілка для інтеграції — **`main-dev`**. Усі зміни з feature-гілок потрапляють туди через **Pull Request** з перевіркою CI.

Детальніше (коротка шпаргалка для команди): [`.github/BRANCH_PROTECTION.md`](.github/BRANCH_PROTECTION.md).

### Що запускає CI

Файл [`.github/workflows/ci.yml`](.github/workflows/ci.yml):

| Подія          | Коли спрацьовує                                  |
| -------------- | ------------------------------------------------ |
| `pull_request` | **Будь-який PR** (у т.ч. `feature` → `main-dev`) |
| `push`         | Прямий push у **`main-dev`** або **`main`**      |

Після push лише у свою feature-гілку (наприклад `refactor-prod`) CI **не** стартує — це нормально. Відкрийте PR у `main-dev`.

| Job        | Що перевіряє                                               |
| ---------- | ---------------------------------------------------------- |
| `frontend` | Prettier → ESLint → Vitest → `npm run build` (Node **20**) |
| `backend`  | Laravel Pint → PHPUnit (MySQL 8 у CI)                      |

У PR зелені галочки: **`frontend`**, **`backend`**.

### 1. Увімкнути Actions (один раз)

**Settings → Actions → General**

- **Actions permissions** → _Allow all actions_
- **Workflow permissions** → за замовчуванням _Read repository contents_ (достатньо)
- **Artifact and log retention**, **Fork pull request workflows** — можна не змінювати

Ветка на момент налаштування **не важлива** — це параметри всього репозиторію.

### 2. Робочий процес для розробника

```bash
git checkout -b my-feature main-dev
# ... зміни ...
git push origin my-feature
```

На GitHub: **New Pull Request** → base **`main-dev`** ← compare **`my-feature`**.

Дочекайтесь зелених `frontend` і `backend`, отримайте approve, змерджіть.

Локально перед PR (як у CI):

```bash
# Frontend
cd crm-frontend
npm run format:check && npm run lint && npm test && npm run build

# Backend (у Docker)
docker exec crm_system_backend composer lint
docker exec crm_system_backend composer test
```

Повний набір команд для команди — у розділі [Команди для розробника](#команди-для-розробника) нижче.

### 3. Захист гілки `main-dev` (branch ruleset)

**Settings → Branches → Add branch ruleset**

| Поле               | Значення                       |
| ------------------ | ------------------------------ |
| Ruleset name       | напр. `Protect main-dev`       |
| Enforcement status | **Active**                     |
| Target branches    | Include by pattern: `main-dev` |

**Branch rules** (увімкнути):

- **Require a pull request before merging**
  - Required approvals: **1**
  - Dismiss stale approvals when new commits are pushed — рекомендовано
- **Require status checks to pass** → обрати **`frontend`** і **`backend`**
  - Require branches to be up to date before merging — рекомендовано
- **Block force pushes** — рекомендовано

Checks `frontend` / `backend` з’являться в списку лише після **першого успішного** прогону CI на PR у `main-dev`.

#### Code Owners і «Require review from specific teams»

- Файл [`.github/CODEOWNERS`](.github/CODEOWNERS): `@andrey918002`, `@Modestayn` — GitHub **запросить** їх на review у PR.
- Пункт **Require review from Code Owners** у ruleset може **не відображатися** (залежить від типу акаунта та default branch).
- **Require review from specific teams** — це для **GitHub Teams** в Organization, **не** заміна CODEOWNERS. Якщо teams не створені — **не вмикайте**.
- Для малої команди достатньо **Required approvals: 1** + домовленість не мерджити без review.

Якщо Code Owners не спрацьовує: переконайтесь, що `.github/CODEOWNERS` є на **default branch** репозиторію (**Settings → General → Default branch**).

### 4. Обмеження GitHub Free (приватний репозиторій)

Можливе повідомлення:

> _Your rulesets won't be enforced on this private repository until you move to GitHub Team organization account._

**Що це означає:**

| Працює на Free                                   | Не enforce’иться без платного плану            |
| ------------------------------------------------ | ---------------------------------------------- |
| GitHub Actions, CI, червоні/зелені checks        | **Жорстке блокування** кнопки Merge ruleset’ом |
| PR, коментарі, review, CODEOWNERS (запит review) | Автоматична заборона merge без CI/approve      |

**Що робити без оплати:** покладатися на CI + процес команди (не мерджити з червоними checks).  
**Платні варіанти:** GitHub **Pro** (особистий акаунт) або **Team** (organization) — тоді branch protection **блокує** merge на рівні GitHub.

Classic branch protection на приватному Free-репо зазвичай має **те саме** обмеження.

### 5. Економія хвилин Actions

- У workflow увімкнено `concurrency` — скасовує старі прогони тієї ж гілки.
- Кеш npm (`crm-frontend/package-lock.json`) і Composer (`crm-backend/composer.lock`).
- CI лише на PR і push у `main-dev` / `main` — не на кожну feature-гілку.

---

## Команди для розробника

Єдиний чеклист для фронта і бека. Рекомендовано запускати **у Docker** (бек потребує MySQL).

### Frontend (`crm-frontend`)

| Команда                | Що робить                           |
| ---------------------- | ----------------------------------- |
| `npm run format`       | Prettier — автоформатування         |
| `npm run format:check` | Prettier — лише перевірка (як у CI) |
| `npm run lint:fix`     | ESLint — автофікс                   |
| `npm run lint`         | ESLint — перевірка                  |
| `npm test`             | Vitest (unit/integration)           |
| `npm run build`        | TypeScript + production build       |

```bash
cd crm-frontend

# Автовиправлення
npm run format
npm run lint:fix

# Перевірка (як CI)
npm run format:check
npm run lint
npm test
npm run build
```

### Backend (`crm-backend`)

Backend **не використовує npm** — лише Composer і PHP.

| Команда             | Що робить                           |
| ------------------- | ----------------------------------- |
| `composer format`   | Laravel Pint — автоформатування     |
| `composer lint:fix` | Те саме, що `format`                |
| `composer lint`     | Pint `--test` (як у CI)             |
| `composer test`     | PHPUnit (MySQL `crm_business_test`) |

```bash
cd crm-backend

# Автовиправлення
composer format
# composer lint:fix   # альтернатива format

# Перевірка (як CI)
composer lint
composer test
```

**У Docker** (рекомендовано):

```bash
docker exec crm_system_backend composer format
docker exec crm_system_backend composer lint
docker exec crm_system_backend composer test
```

### Міграції БД

Після `git pull`, якщо з’явились **нові файли** в `crm-backend/database/migrations/`:

```bash
docker exec crm_system_backend php artisan migrate
```

| Ситуація                                            | Що робити                                                         |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| **Ваша поточна feature-гілка** (де є нові міграції) | `migrate` **зараз**, щоб локальна БД відповідала коду             |
| **Після merge в `main-dev`**                        | Кожен розробник робить `git pull` + `migrate` на **своїй** машині |
| **На кожній гілці окремо**                          | Ні — migrate потрібен лише коли в коді є **непрогнані** міграції  |
| **CI (GitHub Actions)**                             | `RefreshDatabase` у тестах проганяє міграції автоматично          |
| **Production**                                      | `migrate` один раз після деплою                                   |

---

## Розробка та збірка

### Backend

- PHP 8.2+, Laravel 12, Spatie Permission — **API-only** (без Inertia, Breeze, Vite, `resources/js`).
- JSON API: `crm-backend/routes/api.php` (префікс `/api`).
- Сесія SPA: `crm-backend/routes/auth.php` — POST `/login`, `/register`, `/logout`, скидання пароля.
- Health: `GET /up`, `GET /` → JSON.
- Сервіси: `ScheduleService`, `TeacherWorkloadAnalyticsService`, `Services/Chat/*`, …
- Observer `LessonObserver` — Telegram при зміні уроків.
- Журнал відвідуваності: `attendance_records`.
- **Верифікація email** (roadmap): нові ендпоінти в API + UI у React, не server-rendered форми.

**Структура `app/`:**

| Шар                       | Призначення                                           |
| ------------------------- | ----------------------------------------------------- |
| `Http/Controllers/Api/`   | Тонкі HTTP-обробники JSON API                         |
| `Http/Requests/{Domain}/` | Валідація вхідних даних                               |
| `Http/Resources/`         | Серіалізація відповідей API                           |
| `Services/`               | Бізнес-логіка (schedule, dashboard, chat, attendance) |
| `Services/Chat/`          | Мессенджер: listing, membership, creation             |
| `Policies/`               | Авторизація на рівні моделей                          |
| `Observers/`              | Побічні ефекти (Telegram, тощо)                       |

### Frontend

- React 19, Vite, TanStack Query, react-hook-form + zod, i18next.
- Структура: `crm-frontend/src/features/` (admin, teacher, schedule, communication).
- Розклад: `features/schedule/`, ключі — `hooks/queries/scheduleQueryKeys.ts`.
- Документація: [crm-frontend/onboarding/](crm-frontend/onboarding/).

### Structured logging (dev)

Під час `npm run dev` у терміналі IDE з’являються JSON-логи:

- **Backend** — `api request`, `db query`, доменні події (`StructuredLog::domain` у сервісах).
- **Frontend** — HTTP interceptors + `createLogger(scope)` у hooks (Dashboard, Notifications, GroupRoster, AdminNotes, …).

Налаштування: `VITE_CRM_LOGS`, `VITE_CRM_TERMINAL_LOGS` у `crm-frontend/.env`. Повний гайд: [crm-frontend/onboarding/09-structured-logging.md](crm-frontend/onboarding/09-structured-logging.md).

### Production build фронта

```bash
cd crm-frontend
npm ci
npm run build
# артефакти в crm-frontend/dist/
```

---

## Усунення несправностей

| Симптом                           | Що перевірити                                                                                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `telegram:test` падає             | `TELEGRAM_*` у `.env`, `config:clear`                                                                                                                           |
| Урок створено, Telegram тиша      | `docker compose ps` → `queue`; `jobs` у БД                                                                                                                      |
| Чат без real-time                 | `reverb` Up, `REVERB_HOST=localhost`, логи `crm_system_reverb`                                                                                                  |
| 419 / CSRF                        | `SANCTUM_STATEFUL_DOMAINS`, csrf-cookie перед login                                                                                                             |
| `GET /api/user` → 401 після login | У `bootstrap/app.php` має бути `$middleware->statefulApi()` (сесія з `/login` → `/api/*`). Перезапустіть backend після pull                                     |
| `GET /api/user` → **500** після login | Часто **непрогнані міграції** після `git pull` (напр. `last_seen_at`). `docker exec crm_system_backend php artisan migrate:status`, потім `php artisan migrate` |
| Login не тримається               | Відкривайте фронт лише на `http://localhost:5173`, не `127.0.0.1` (`SESSION_DOMAIN=localhost`). Логін: `admin@example.com` / `password` після `db:seed`         |
| `ERR_CONNECTION_RESET` на :5173   | Vite має слухати `0.0.0.0` (`host: true` у `vite.config.ts`). Перезапуск: `docker compose restart frontend`. У логах має бути `Network: http://172.x.x.x:5173/` |
| Тести зіпсували prod БД           | Прибрати `DB_DATABASE` з `docker-compose` environment                                                                                                           |
| Фільтр викладача «пустий»         | Урок без `teacher_id` і без викладача в групі не потрапляє в фільтр                                                                                             |
| Статистика ЗП не змінилась        | Скасуйте урок — cancelled не рахуються                                                                                                                          |

---

## Відомі обмеження

| #   | Опис                                               | Рекомендація                                   |
| --- | -------------------------------------------------- | ---------------------------------------------- |
| 1   | Бандл фронта > 500 KB                              | Code-splitting (`React.lazy`) для адмін/чату   |
| 2   | `php artisan test` на хості без Docker             | Завжди тестувати в контейнері                  |
| 3   | Dashboard: TODO i18n для підписів графіків         | Винести рядки в `i18n`                         |
| 4   | Chat / Messenger — часткове покриття smoke-тестами | Розширити тести (reactions, group chat)        |
| 5   | Branch ruleset на Free + private                   | CI працює; жорсткий merge gate — лише Pro/Team |

---

## Корисні посилання

- `crm-backend/README.md` — API-only backend, маршрути сесії, тести, Artisan
- `crm-frontend/README.md` — швидкий старт фронта
- `crm-frontend/onboarding/README.md` — **онбординг** (архітектура, модулі, workflow, deploy)

**Ліцензія / автор:** див. репозиторій `crm-system`.
