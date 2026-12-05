import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { createLogEvent, type CrmLogEvent } from '@/lib/logEvent';
import { emitLogEvent } from '@/lib/logger';

const SENSITIVE_KEY = /password|token|secret|authorization|cookie|xsrf/i;
const MAX_JSON_LENGTH = 4000;

function isDevLoggingEnabled(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_CRM_LOGS !== 'false';
}

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redactValue);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
        key,
        SENSITIVE_KEY.test(key) ? '[REDACTED]' : redactValue(nested),
      ]),
    );
  }
  return value;
}

function truncateJson(value: unknown): unknown {
  if (value === undefined || value === null) return value;
  try {
    const redacted = redactValue(value);
    const text = typeof redacted === 'string' ? redacted : JSON.stringify(redacted);
    if (text.length <= MAX_JSON_LENGTH) {
      return redacted;
    }
    return `${text.slice(0, MAX_JSON_LENGTH)}… (+${text.length - MAX_JSON_LENGTH} chars)`;
  } catch {
    return '[unserializable]';
  }
}

function buildFullUrl(config: InternalAxiosRequestConfig): string {
  const base = (config.baseURL ?? '').replace(/\/$/, '');
  const path = config.url ?? '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;

  let url = `${base}${path.startsWith('/') ? path : `/${path}`}`;

  if (config.params && typeof config.params === 'object') {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(config.params as Record<string, unknown>)) {
      if (value === undefined || value === null) continue;
      search.set(key, String(value));
    }
    const qs = search.toString();
    if (qs) url += `?${qs}`;
  }

  return url;
}

function getDurationMs(config: InternalAxiosRequestConfig): number | undefined {
  const start = config.metadata?.startTime;
  return start ? Date.now() - start : undefined;
}

function parseRequestData(config: InternalAxiosRequestConfig): unknown {
  if (config.data === undefined || config.data === null || config.data === '') {
    return undefined;
  }
  if (typeof config.data === 'string') {
    try {
      return truncateJson(JSON.parse(config.data));
    } catch {
      return truncateJson(config.data);
    }
  }
  return truncateJson(config.data);
}

function emitHttpEvent(
  level: CrmLogEvent['level'],
  name: string,
  config: InternalAxiosRequestConfig,
  extra: Partial<CrmLogEvent> = {},
): void {
  const method = (config.method ?? 'GET').toUpperCase();
  emitLogEvent(
    createLogEvent(level, name, {
      scope: 'HTTP',
      requestMethod: method,
      requestPath: buildFullUrl(config),
      requestDuration: getDurationMs(config),
      requestData: parseRequestData(config),
      ...extra,
    }),
  );
}

function logResponse(config: InternalAxiosRequestConfig, status: number, data?: unknown): void {
  const method = (config.method ?? 'GET').toUpperCase();
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  emitHttpEvent('info', 'http response', config, {
    responseStatus: status,
    responseData: isMutation ? truncateJson(data) : undefined,
  });
}

function logError(error: AxiosError): void {
  const config = error.config;
  if (!config) {
    emitLogEvent(
      createLogEvent('error', 'http error', {
        scope: 'HTTP',
        data: { message: error.message, code: error.code },
      }),
    );
    return;
  }

  const status = error.response?.status;
  const url = buildFullUrl(config);

  if (status === 401 && url.includes('/api/user')) {
    emitHttpEvent('debug', 'http response', config, {
      responseStatus: status,
      data: { note: 'guest session' },
    });
    return;
  }

  emitHttpEvent('error', 'http error', config, {
    responseStatus: status ?? 'NETWORK',
    responseData: truncateJson(error.response?.data),
    data: { message: error.message, code: error.code },
  });
}

export function setupHttpLogging(client: AxiosInstance): void {
  if (!isDevLoggingEnabled()) return;

  client.interceptors.request.use(
    (config) => {
      config.metadata = { startTime: Date.now() };
      return config;
    },
    (error) => {
      emitLogEvent(
        createLogEvent('error', 'http request error', {
          scope: 'HTTP',
          data: error,
        }),
      );
      return Promise.reject(error);
    },
  );

  client.interceptors.response.use(
    (response) => {
      logResponse(response.config, response.status, response.data);
      return response;
    },
    (error) => {
      if (error && typeof error === 'object' && 'isAxiosError' in error) {
        logError(error as AxiosError);
      } else {
        emitLogEvent(
          createLogEvent('error', 'http error', {
            scope: 'HTTP',
            data: error,
          }),
        );
      }
      return Promise.reject(error);
    },
  );
}
