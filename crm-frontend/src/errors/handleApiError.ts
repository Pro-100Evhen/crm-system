import { createLogger, type Logger } from '@/lib/logger';
import { notify } from '@/utils/notify';
import { getApiErrorMessage } from './parseApiError';

const defaultLog = createLogger('Api');

export interface HandleApiErrorOptions {
  scope?: string;
  notifyUser?: boolean;
  logLevel?: 'error' | 'warn';
}

export function handleApiError(
  error: unknown,
  fallback: string,
  options: HandleApiErrorOptions = {},
): string {
  const { scope, notifyUser = true, logLevel = 'error' } = options;
  const message = getApiErrorMessage(error, fallback);
  const log: Logger = scope ? createLogger(scope) : defaultLog;

  if (logLevel === 'warn') {
    log.warn('api error', { message, error });
  } else {
    log.error('api error', { message, error });
  }

  if (notifyUser) {
    notify(message, 'error');
  }

  return message;
}

export function logError(scope: string, message: string, error?: unknown): void {
  createLogger(scope).error('application error', { message, error });
}
