# Onboarding: CRM Frontend

Документація для розробників, які підключаються до **React SPA** (`crm-frontend`). Бекенд і Docker описані в [кореневому README](../../README.md) монорепо.

---

## Шлях онбордингу (рекомендований)

| День           | Що прочитати                                                                                | Результат                                         |
| -------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **1**          | [01-overview.md](./01-overview.md) → [02-getting-started.md](./02-getting-started.md)       | Проєкт запущений локально або в Docker, є логін   |
| **2**          | [03-architecture.md](./03-architecture.md) → [04-codebase-guide.md](./04-codebase-guide.md) | Розумієте шари, `@/`, куди класти новий код       |
| **3**          | [05-api-and-auth.md](./05-api-and-auth.md) → [06-modules.md](./06-modules.md)               | Знаєте Sanctum, ендпоінти, бізнес-модулі UI       |
| **4**          | [07-development-workflow.md](./07-development-workflow.md)                                  | Git/PR, commit format, lint, тести, типові задачі |
| **4+**         | [09-structured-logging.md](./09-structured-logging.md)                                      | JSON-логи в терміналі IDE під час `npm run dev`   |
| **За потреби** | [08-deploy.md](./08-deploy.md)                                                              | Production-збірка та деплой                       |

Після дня 1 ви повинні відкрити http://localhost:5173, увійти й побачити інтерфейс своєї ролі.

---

## Зміст документації

| Файл                                                       | Тема                                             |
| ---------------------------------------------------------- | ------------------------------------------------ |
| [01-overview.md](./01-overview.md)                         | Що за продукт, монорепо, ролі, стек              |
| [02-getting-started.md](./02-getting-started.md)           | Вимоги, Docker, локальний dev, `.env`, перевірка |
| [03-architecture.md](./03-architecture.md)                 | Архітектура SPA, data flow, lazy routes          |
| [04-codebase-guide.md](./04-codebase-guide.md)             | Структура `src/`, правила шарів, іменування      |
| [05-api-and-auth.md](./05-api-and-auth.md)                 | HTTP-клієнт, Sanctum, CSRF, `api/*`              |
| [06-modules.md](./06-modules.md)                           | Модулі: admin, teacher, schedule, chat           |
| [07-development-workflow.md](./07-development-workflow.md) | Git workflow, PR, commit format, тести, lint     |
| [08-deploy.md](./08-deploy.md)                             | Build, preview, production                       |
| [09-structured-logging.md](./09-structured-logging.md)     | Structured JSON logs → IDE terminal              |

---

## Швидкі команди

```bash
cd crm-frontend
npm install
cp .env.example .env    # Linux/macOS; на Windows: Copy-Item .env.example .env
npm run dev             # http://localhost:5173 + structured logs (backend tail)
```

З Docker (з кореня репо): `./init.sh` або `docker compose up -d` — див. [02-getting-started.md](./02-getting-started.md).

```bash
npm run format          # Prettier
npm run lint:fix        # ESLint --fix
npm run lint            # ESLint
npm test                # Vitest (tests/unit/)
npm run build           # tsc + production bundle
```

---

## Куди дивитись у коді першим

1. `src/main.tsx` — вхід, QueryClient, i18n
2. `src/app/App.tsx` — маршрути та lazy-сторінки
3. `src/context/AuthContext.tsx` — сесія користувача
4. `src/lib/http/client.ts` — axios + interceptors
5. `src/features/` — бізнес-UI по доменах

---

## Контакти та оновлення

- Зміни в структурі `src/` — оновлюйте **04-codebase-guide** і **03-architecture**.
- Нові ендпоінти — **05-api-and-auth** і **06-modules**.
- Нові npm-скрипти — **02-getting-started** і цей README.
