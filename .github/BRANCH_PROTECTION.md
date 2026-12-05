# CI та merge лише після lint + тестів + апруву тімліда

Репозиторій на **GitHub Free** (приватний). Цього плану достатньо для:

- GitHub Actions (~2000 хв/міс для приватних репо)
- Status checks (`frontend`, `backend`) на кожному PR

**Важливо (Free + private):** ruleset / branch protection можуть **не блокувати** кнопку Merge без **GitHub Pro** (особистий акаунт) або **GitHub Team** (organization). CI і checks працюють; дисципліна merge — процес команди. Детальніше: [README.md](../README.md#ci--github-actions).

## 1. Пайплайн

Файл [`.github/workflows/ci.yml`](./workflows/ci.yml) запускає два job на кожен PR і push у `main-dev` / `main`:

| Check      | Що робить                                               |
| ---------- | ------------------------------------------------------- |
| `frontend` | `format:check` → `lint` → `test` → `build`              |
| `backend`  | Laravel Pint (`lint`) → `php artisan test` (MySQL у CI) |

Після першого успішного прогону ці імена зʼявляться в налаштуваннях branch protection.

## 2. Захист гілки `main-dev` (тімлід не змержить без CI)

**Settings → Branches → Add branch ruleset** (або classic rule) для `main-dev`:

1. **Require a pull request before merging** — увімкнути.
2. **Require approvals** — мінімум 1 (від одного з code owners: `@andrey918002` або `@Modestayn`).
3. **Require review from Code Owners** — якщо є в UI ([CODEOWNERS](./CODEOWNERS): `@andrey918002`, `@Modestayn`). Якщо немає — лишіть **Required approvals: 1**; не плутайте з _Require review from specific teams_ (лише для GitHub Teams).
4. **Require status checks to pass** — увімкнути й обрати:
   - `frontend`
   - `backend`
5. **Require branches to be up to date before merging** — рекомендовано.
6. **Do not allow bypassing the above settings** — для адмінів теж (за бажанням команди).

На платному плані GitHub не дозволяє **Merge**, поки checks червоні. На Free + private enforcement може бути вимкнений — тоді орієнтуйтесь на зелений CI вручну.

## 3. CODEOWNERS (хто має апрувити)

[`.github/CODEOWNERS`](./CODEOWNERS) — на весь репозиторій:

- `@andrey918002`
- `@Modestayn`

Достатньо **одного** approve від будь-якого з них. Якщо потрібен approve **від обох** — у правилі гілки встановіть **Required approvals: 2**.

## 4. Локальні команди перед PR

**Frontend** (`crm-frontend`):

```bash
npm run format        # Prettier — виправити форматування
npm run lint:fix      # ESLint — автофікс де можливо
npm run lint          # перевірка (як у CI)
npm test
npm run build
```

**Backend** (`crm-backend`):

```bash
composer format       # Pint — виправити стиль PHP
composer lint         # перевірка без змін (як у CI)
composer test
```

## 5. Економія хвилин Actions

Workflow уже використовує `concurrency` (скасовує старі прогони тієї ж гілки) і кеш npm/composer. Додатково можна в Settings → Actions вимкнути workflows для непотрібних подій — за замовчуванням CI на `pull_request` і `push` у `main-dev` / `main`.
