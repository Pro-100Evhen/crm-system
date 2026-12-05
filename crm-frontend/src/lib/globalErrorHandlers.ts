import { createLogger } from '@/lib/logger';

const globalLog = createLogger('Global');

function isDevLoggingEnabled(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_CRM_LOGS !== 'false';
}

export function installGlobalErrorHandlers(): void {
  if (!isDevLoggingEnabled()) return;

  window.addEventListener('error', (event) => {
    globalLog.error('uncaught error', {
      message: event.message,
      filename: event.filename,
      line: event.lineno,
      column: event.colno,
      error: event.error,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    globalLog.error('unhandled promise rejection', {
      reason: event.reason,
    });
  });

  globalLog.info('global handlers ready', {
    note: 'uncaught errors are forwarded to IDE terminal',
  });
}
