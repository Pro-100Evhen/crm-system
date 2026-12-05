import { createLogEvent, type CrmLogEvent, type LogLevel } from '@/lib/logEvent';

export interface Logger {
  debug: (name: string, data?: unknown) => void;
  info: (name: string, data?: unknown) => void;
  warn: (name: string, data?: unknown) => void;
  error: (name: string, data?: unknown) => void;
  event: (event: CrmLogEvent) => void;
}

const isDev = import.meta.env.DEV;
const trackingEnabled = import.meta.env.VITE_CRM_LOGS !== 'false';
const terminalEnabled = import.meta.env.VITE_CRM_TERMINAL_LOGS !== 'false';
const browserEnabled = import.meta.env.VITE_CRM_BROWSER_LOGS === 'true';

async function sendEventToTerminal(event: CrmLogEvent): Promise<void> {
  if (!isDev || !trackingEnabled || !terminalEnabled) return;

  try {
    await fetch('/__crm_log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
      keepalive: true,
    });
  } catch {
    /* terminal logger unavailable */
  }
}

function writeToBrowser(event: CrmLogEvent): void {
  if (!browserEnabled) return;
  const line = `${event.level}: ${JSON.stringify(event)}`;
  switch (event.level) {
    case 'warn':
      console.warn(line);
      break;
    case 'error':
      console.error(line);
      break;
    default:
      console.info(line);
  }
}

function emit(event: CrmLogEvent): void {
  if (isDev) {
    void sendEventToTerminal(event);
  } else if (event.level === 'error' || event.level === 'warn') {
    writeToBrowser(event);
  }

  if (browserEnabled) {
    writeToBrowser(event);
  }
}

function write(level: LogLevel, scope: string, name: string, data?: unknown): void {
  const event = createLogEvent(level, name, {
    scope,
    ...(data !== undefined ? { data } : {}),
  });
  emit(event);
}

export function createLogger(scope: string): Logger {
  return {
    debug: (name, data) => write('debug', scope, name, data),
    info: (name, data) => write('info', scope, name, data),
    warn: (name, data) => write('warn', scope, name, data),
    error: (name, data) => write('error', scope, name, data),
    event: (event) => emit({ ...event, scope: event.scope ?? scope }),
  };
}

export function emitLogEvent(event: CrmLogEvent): void {
  emit(event);
}
