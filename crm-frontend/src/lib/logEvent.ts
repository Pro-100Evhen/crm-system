export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface CrmLogEvent {
  app: string;
  env: string;
  timestamp: string;
  uuid: string;
  level: LogLevel;
  name: string;
  source: 'frontend';
  scope?: string;
  message?: string;
  requestMethod?: string;
  requestPath?: string;
  requestDuration?: number;
  requestData?: unknown;
  responseStatus?: number | string;
  responseData?: unknown;
  data?: unknown;
}

const APP_NAME = 'crm-frontend';

export function createLogEvent(
  level: LogLevel,
  name: string,
  extra: Omit<CrmLogEvent, 'app' | 'env' | 'timestamp' | 'uuid' | 'level' | 'name' | 'source'> = {},
): CrmLogEvent {
  return {
    app: APP_NAME,
    env: import.meta.env.MODE ?? 'development',
    timestamp: new Date().toISOString(),
    uuid: crypto.randomUUID(),
    level,
    name,
    source: 'frontend',
    ...extra,
  };
}
