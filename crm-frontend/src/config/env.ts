function readEnv(name: string): string | undefined {
  const value = import.meta.env[name];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function requireEnv(name: string, devFallback?: string): string {
  const value = readEnv(name);
  if (value) return value;
  if (import.meta.env.DEV && devFallback) return devFallback;
  throw new Error(
    `[CRM] Missing required environment variable ${name}. Set it in .env before building or running.`,
  );
}

function optionalEnv(name: string, devFallback: string): string {
  const value = readEnv(name);
  if (value) return value;
  if (import.meta.env.DEV) return devFallback;
  throw new Error(
    `[CRM] Missing required environment variable ${name}. Set it in .env before building or running.`,
  );
}

export const API_BASE_URL = requireEnv('VITE_API_BASE_URL', 'http://localhost:8000');

/** У dev увімкнено за замовчуванням; у production — лише з VITE_ENABLE_REGISTER=true */
export const REGISTRATION_ENABLED = (() => {
  const flag = readEnv('VITE_ENABLE_REGISTER');
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  return import.meta.env.DEV;
})();

export const ECHO_CONFIG = {
  key: optionalEnv('VITE_PUSHER_APP_KEY', 'local-key'),
  cluster: optionalEnv('VITE_PUSHER_APP_CLUSTER', 'mt1'),
  host: optionalEnv('VITE_PUSHER_HOST', '127.0.0.1'),
  port: Number(optionalEnv('VITE_PUSHER_PORT', '8080')),
  scheme: optionalEnv('VITE_PUSHER_SCHEME', 'http') as 'http' | 'https',
};
