# CRM System — інструкції для AI-агентів

Перед роботою з цим репозиторієм прочитайте політики в [`agent-security-rules/`](./agent-security-rules/README.md).

## Обов'язкові правила

1. **Не читайте `.env*`** — див. [NO_ENV_ACCESS.md](./agent-security-rules/NO_ENV_ACCESS.md)
2. **Не витікайте секрети** — див. [NO_SECRETS_IN_OUTPUT.md](./agent-security-rules/NO_SECRETS_IN_OUTPUT.md)
3. **Дотримуйтесь scope** — див. [SCOPE.md](./agent-security-rules/SCOPE.md)

## Структура монорепо

| Каталог | Стек |
| ------- | ---- |
| `crm-frontend/` | React 19, Vite, TanStack Query, **Zustand** (клієнтський стан) |
| `crm-backend/` | Laravel API |

## Стан на фронтенді

- **Серверний стан** → TanStack Query (`src/hooks/queries/`)
- **Глобальний клієнтський стан** → Zustand (`src/stores/`)
- **Форми** → react-hook-form + zod

## Онбординг для розробників

Документація: `crm-frontend/onboarding/`

## Ігнор-файли

- `.cursorignore` — індексація Cursor
- `.aiignore` — індексація для інших AI-інструментів
- `.gitignore` — git (не регулює поведінку агента)
