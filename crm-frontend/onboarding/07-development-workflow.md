# 07. Робочий процес розробки

## Щоденний цикл

Перед початком роботи **завжди** підтягуйте актуальний `main-dev`:

```bash
git checkout main-dev
git pull origin main-dev
git checkout -b CRM-123-short-description   # назва гілки = ідентифікатор тікета
```

Далі — звичний dev-цикл:

```bash
cd crm-frontend
npm install          # якщо змінився package-lock.json
npm run dev
```

Паралельно API (Docker або локальний `php artisan serve` на :8000).

> Якщо над задачею працюєте кілька днів — періодично робіть `git pull origin main-dev` (rebase або merge у свою feature-гілку), щоб уникнути великих конфліктів перед PR.

## Якість коду

```bash
npm run format       # Prettier — виправити форматування
npm run lint:fix     # ESLint — автофікс де можливо
npm run lint         # ESLint 9 + typescript-eslint (як у CI)
npm test             # Vitest, tests/unit/
npm run build        # обов'язково перед відкриттям PR
```

У CI (`.github/workflows/ci.yml`): `format:check` → `lint` → `test` → `build` на кожен PR. Налаштування merge: [.github/BRANCH_PROTECTION.md](../../.github/BRANCH_PROTECTION.md).

## Типові задачі

### Додати поле в форму уроку

1. `features/schedule/schemas/lessonSchema.ts` — zod + тип.
2. `LessonFormModal.tsx` — поле + `react-hook-form`.
3. `api/schedule.ts` — payload у POST/PUT.
4. Тест у `tests/unit/schedule/` якщо логіка нетривіальна.
5. Переклади `public/locales/*/translation.json`.

### Новий GET з кешем

1. Функція в `api/<domain>.ts`.
2. `useQuery` у `hooks/queries/use*.ts`.
3. Key у `*QueryKeys.ts`.
4. Компонент лише викликає hook.

### Новий підрозділ адміна

1. Компонент у `features/admin/pages/` або `components/`.
2. `<Route path='...'>` у `Admin.tsx`.
3. Пункт у `menuConfig` (шлях = `location.pathname`).
4. Документація: [06-modules.md](./06-modules.md).

### Виправити помилку API в UI

1. Перевірити Network: статус, тіло `errors`.
2. `getApiErrorMessage` / `parseApiError` у `errors/`.
3. Не дублювати парсинг у компоненті.

## Тести

Розташування: `tests/unit/**/*.test.ts`.

| Домен            | Що покриваємо                                             |
| ---------------- | --------------------------------------------------------- |
| `errors/`        | parseApiError, validation messages                        |
| `admin/`         | mapAdminDashboardData, period stats, profitChartData, zod |
| `schedule/`      | фільтри, calendar helpers, lessonSchema                   |
| `communication/` | chatDisplay                                               |
| `workload/`      | періоди, formatUah                                        |
| `hooks/`         | стабільність query keys                                   |
| `api/`           | students (mock axios)                                     |

```bash
npm test              # CI mode
npm run test:watch    # локальна розробка
```

Додавайте тести для **чистої логіки** (map, filter, zod parse), не для snapshot усього UI.

## Git і Pull Request

Повна політика гілок і CI: [`.github/BRANCH_PROTECTION.md`](../../.github/BRANCH_PROTECTION.md), кореневий [README.md](../../README.md#ci--github-actions).

### Гілки

| Гілка             | Призначення                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| **`main-dev`**    | Єдина інтеграційна гілка для щоденної розробки. Усі feature-гілки мерджаться сюди через PR.            |
| **`main`**        | Лише релізи. **Ніколи не пушимо код напряму в `main`.**                                                |
| **feature-гілка** | Одна задача = одна гілка. Назва = **ідентифікатор тікета** (наприклад `CRM-123`, `CRM-456-fix-login`). |

**Заборонено:**

- прямий push у `main` або `main-dev` (без PR і рев’ю);
- merge свого PR без approve від ліда;
- merge з червоними CI checks.

### Повний цикл задачі

```bash
# 1. Актуальний main-dev
git checkout main-dev
git pull origin main-dev

# 2. Гілка за тікетом
git checkout -b CRM-123-add-lesson-field

# 3. Робота, коміти (див. формат нижче)
git add .
git commit -m "feat(schedule): add lesson field to form"

# 4. Push feature-гілки (не main / main-dev!)
git push -u origin CRM-123-add-lesson-field
```

На GitHub: **New Pull Request** → base **`main-dev`** ← compare **`CRM-123-...`**.

### Формат commit-повідомлень

Використовуємо [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <короткий опис українською або англійською>
```

| Type       | Коли використовувати                      |
| ---------- | ----------------------------------------- |
| `feat`     | Нова функціональність                     |
| `fix`      | Виправлення бага                          |
| `refactor` | Рефакторинг без зміни поведінки           |
| `chore`    | Технічні задачі: deps, конфіг, скрипти    |
| `docs`     | Документація                              |
| `test`     | Тести                                     |
| `style`    | Форматування (Prettier, без зміни логіки) |
| `perf`     | Оптимізація продуктивності                |
| `ci`       | Зміни в CI/CD                             |
| `build`    | Збірка, Docker, webpack/vite              |

**Scope** (опційно) — домен: `schedule`, `admin`, `auth`, `api`, `backend`.

Приклади:

```text
feat(schedule): add recurring lesson option
fix(auth): handle expired session redirect
refactor(admin): extract dashboard stats mapper
chore: bump vite to 6.x
docs(onboarding): add git workflow section
```

### Створення PR

1. **Base branch** — завжди `main-dev`, не `main`.
2. **Assignee / Reviewer** — призначте людину, яка буде рев’юити:
   - зміни у `crm-frontend/` → **лід фронтенду**;
   - зміни у `crm-backend/` → **лід бекенду**;
   - монорепо (фронт + бек) → обидва ліди або домовленість у тікеті.
3. **Посилання на тікет** — **обов’язково** в описі PR (URL задачі в трекері).
4. **Опис** — що змінено, як перевірити вручну, скріни/відео для UI-змін.
5. **Розмір** — маленькі PR за доменом (schedule, admin, chat) легше рев’юити.

Шаблон опису PR:

````markdown
## Тікет

https://.../CRM-123

## Що зроблено

- ...

## Як перевірити

1. ...
2. ...

### CI, lint і тести

Після відкриття PR GitHub Actions запускає checks **`frontend`** і **`backend`**.

**Обов’язково:**

- дочекатися завершення CI;
- якщо checks **червоні** — виправити локально, закомітити, запушити знову;
- не просити merge, поки checks не **зелені**.

Локально перед push (як у CI):

```bash
# Frontend
cd crm-frontend
npm run format
npm run lint:fix
npm run lint
npm test
npm run build

# Backend (Docker)
docker exec crm_system_backend composer format
docker exec crm_system_backend composer lint
docker exec crm_system_backend composer test
```
````

Якщо після ваших комітів хтось вмержив зміни в `main-dev` — оновіть гілку:

```bash
git fetch origin
git rebase origin/main-dev   # або merge origin/main-dev
git push --force-with-lease  # після rebase, якщо гілка вже була на remote
```

### Approve і merge

- **Approve** мають право лише **ліди** (див. [`.github/CODEOWNERS`](../../.github/CODEOWNERS)).
- Розробник **не мерджить** свій PR без approve.
- Після merge — інші розробники роблять `git pull origin main-dev` і за потреби `migrate` (див. кореневий README).

### Що не комітити

- `.env`, секрети, ключі API
- `dist/`, `node_modules/`, `vendor/`
- локальні налаштування IDE

### Чеклист перед PR

- [ ] `git pull origin main-dev` — гілка актуальна
- [ ] Commit messages у форматі `type(scope): ...`
- [ ] Локально: format + lint + test + build (фронт) / lint + test (бек)
- [ ] У описі PR є **посилання на тікет**
- [ ] Assign / Request review у **відповідного ліда**
- [ ] CI checks зелені

### Чеклист рев’ю (для ліда)

- [ ] lint + test + build проходять
- [ ] Немає прямих axios у components
- [ ] i18n для user-facing текстів
- [ ] Оновлена doc, якщо змінилась структура або онбординг

## Docker-розробник

Після змін у `package.json`:

```bash
docker compose up -d --build frontend
```

Логи:

```bash
docker logs -f crm_system_frontend
docker logs -f crm_system_backend   # api request + db query (structured JSON)
```

Structured logging у терміналі IDE під час локального `npm run dev`: [09-structured-logging.md](./09-structured-logging.md).

## Backend разом із фронтом

- Міграції: `docker exec crm_system_backend php artisan migrate`
- Feature-тести API: `docker exec crm_system_backend php artisan test`
- Не запускайте `php artisan test` на хості без `.env.testing` — див. кореневий README.

## Наступний крок

→ [08-deploy.md](./08-deploy.md)
