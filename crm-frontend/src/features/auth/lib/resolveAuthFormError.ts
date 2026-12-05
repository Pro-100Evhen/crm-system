import { getApiErrorMessage, logError } from '@/errors';

export function resolveAuthFormError(error: unknown, fallback: string): string {
  logError('Auth', fallback, error);
  return getApiErrorMessage(error, fallback);
}
