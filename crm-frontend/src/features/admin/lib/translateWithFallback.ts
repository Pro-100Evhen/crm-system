import type { TFunction } from 'i18next';

/** Повертає переклад або fallback, якщо ключ ще не додано в locale. */
export function translateWithFallback(t: TFunction, key: string, fallback: string): string {
  const value = t(key);
  return value === key ? fallback : value;
}
