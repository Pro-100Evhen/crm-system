import type { Connect, Plugin } from 'vite';

const LOG_PATH = '/__crm_log';

interface CrmLogEvent {
  app: string;
  env: string;
  timestamp: string;
  uuid: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  name: string;
  source: string;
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

interface TerminalLogPayload {
  event?: CrmLogEvent;
  level?: CrmLogEvent['level'];
  scope?: string;
  args?: unknown[];
}

const COLORS = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function levelColor(level: CrmLogEvent['level']): string {
  switch (level) {
    case 'error':
      return COLORS.red;
    case 'warn':
      return COLORS.yellow;
    case 'debug':
      return COLORS.dim;
    default:
      return COLORS.green;
  }
}

function printStructuredEvent(event: CrmLogEvent): void {
  const prefix = `${levelColor(event.level)}${event.level}${COLORS.reset}:`;
  const line = `${prefix} ${JSON.stringify(event)}`;
  const print =
    event.level === 'error' ? console.error : event.level === 'warn' ? console.warn : console.log;
  print(line);
}

function legacyPayloadToEvent(payload: TerminalLogPayload): CrmLogEvent | null {
  if (payload.event) return payload.event;
  if (!payload.level || !payload.scope) return null;

  return {
    app: 'crm-frontend',
    env: 'development',
    timestamp: new Date().toISOString(),
    uuid: 'legacy',
    level: payload.level,
    name: payload.scope,
    source: 'frontend',
    scope: payload.scope,
    data: payload.args,
  };
}

function printToTerminal(payload: TerminalLogPayload): void {
  const event = legacyPayloadToEvent(payload);
  if (event) {
    printStructuredEvent(event);
    return;
  }

  console.log(`${COLORS.dim}debug${COLORS.reset}:`, payload);
}

function readBody(req: Connect.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function isLogRequest(req: Connect.IncomingMessage): boolean {
  const pathname = req.url?.split('?')[0] ?? '';
  return pathname === LOG_PATH;
}

export function terminalLogger(): Plugin {
  return {
    name: 'crm-terminal-logger',
    enforce: 'pre',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!isLogRequest(req)) {
          next();
          return;
        }

        if (req.method === 'GET') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('CRM structured terminal logger active.');
          return;
        }

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }

        try {
          const body = await readBody(req);
          const payload = JSON.parse(body || '{}') as TerminalLogPayload;
          printToTerminal(payload);
          res.statusCode = 204;
          res.end();
        } catch (error) {
          console.error(
            `${COLORS.red}error${COLORS.reset}:`,
            JSON.stringify({
              app: 'crm-frontend',
              name: 'logger invalid payload',
              data: String(error),
            }),
          );
          res.statusCode = 400;
          res.end();
        }
      });

      server.httpServer?.once('listening', () => {
        const address = server.httpServer?.address();
        const port = address && typeof address === 'object' && address.port ? address.port : '?';
        console.log('');
        console.log(
          `${COLORS.cyan}CRM structured logs → IDE terminal (http://localhost:${port})${COLORS.reset}`,
        );
        console.log(
          `${COLORS.dim}  format: info: {"app":"...","name":"http response",...}${COLORS.reset}`,
        );
        console.log(`${COLORS.dim}  disable: VITE_CRM_LOGS=false${COLORS.reset}`);
        console.log('');
      });
    },
  };
}
