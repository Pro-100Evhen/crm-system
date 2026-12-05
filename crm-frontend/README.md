# CRM Frontend (React SPA)

Клієнтська частина CRM: Vite + React 19 + TypeScript + TanStack Query.

## Швидкий старт

```bash
npm install
cp .env.example .env    # Linux/macOS
npm run dev             # http://localhost:5173
```

API за замовчуванням: `http://localhost:8000` (`VITE_API_BASE_URL`).

Повний стек у Docker — з кореня репо: `./init.sh` (див. [кореневий README](../README.md)).

## Onboarding (обов'язково для нових розробників)

**[onboarding/README.md](./onboarding/README.md)** — покроковий онбординг (огляд → запуск → архітектура → модулі → deploy).

| Документ                                                              | Тема                               |
| --------------------------------------------------------------------- | ---------------------------------- |
| [01-overview.md](./onboarding/01-overview.md)                         | Продукт, монорепо, ролі            |
| [02-getting-started.md](./onboarding/02-getting-started.md)           | Docker / локально, `.env`, чеклист |
| [03-architecture.md](./onboarding/03-architecture.md)                 | Шари, data flow, lazy routes       |
| [04-codebase-guide.md](./onboarding/04-codebase-guide.md)             | Куди класти код, conventions       |
| [05-api-and-auth.md](./onboarding/05-api-and-auth.md)                 | Sanctum, `api/*`                   |
| [06-modules.md](./onboarding/06-modules.md)                           | Admin, teacher, schedule, chat     |
| [07-development-workflow.md](./onboarding/07-development-workflow.md) | Lint, тести, PR                    |
| [08-deploy.md](./onboarding/08-deploy.md)                             | Production build                   |

## Production build

```bash
npm ci
npm run build
docker build -f Dockerfile.prod -t crm-frontend:prod .
```

## Скрипти

| Команда              | Опис                                     |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Dev-сервер (HMR)                         |
| `npm run build`      | TypeScript + production bundle → `dist/` |
| `npm run preview`    | Перегляд `dist/`                         |
| `npm run lint`       | ESLint                                   |
| `npm test`           | Vitest (`tests/unit/`)                   |
| `npm run test:watch` | Vitest watch                             |

## Структура

```
src/
├── app/           # маршрути
├── api/           # HTTP по доменах
├── features/      # бізнес-модулі
├── hooks/queries/ # React Query
├── lib/http/      # axios + auth
└── ...
tests/unit/        # юніт-тести
```

Alias імпортів: `@/` → `src/`.
