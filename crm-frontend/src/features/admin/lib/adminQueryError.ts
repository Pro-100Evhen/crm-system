import { getApiErrorMessage } from '@/errors';

export function formatAdminQueryError(error: unknown, fallback: string): string {
  return getApiErrorMessage(error, fallback);
}
