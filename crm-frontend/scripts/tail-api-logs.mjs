#!/usr/bin/env node
/**
 * Streams structured backend logs (info: {...}) into the same IDE terminal as Vite.
 * Requires Docker container crm_system_backend.
 */

import { spawn } from 'node:child_process';

const CONTAINER = 'crm_system_backend';
const STRUCTURED = /^(debug|info|warn|error):\s*\{/;

function pipeLines(stream) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (STRUCTURED.test(trimmed)) {
        process.stdout.write(`${trimmed}\n`);
      }
    }
  });
}

function checkContainerRunning() {
  return new Promise((resolve) => {
    const proc = spawn('docker', ['inspect', '-f', '{{.State.Running}}', CONTAINER], {
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let out = '';
    proc.stdout.on('data', (d) => {
      out += d.toString();
    });
    proc.on('close', () => resolve(out.trim() === 'true'));
    proc.on('error', () => resolve(false));
  });
}

const running = await checkContainerRunning();

if (!running) {
  console.log(
    'info:',
    JSON.stringify({
      app: 'crm-backend',
      name: 'api log tail skipped',
      source: 'backend',
      data: { reason: `Docker container "${CONTAINER}" is not running` },
    }),
  );
  process.exit(0);
}

console.log(
  'info:',
  JSON.stringify({
    app: 'crm-backend',
    name: 'api log tail started',
    source: 'backend',
    data: { container: CONTAINER },
  }),
);

const logs = spawn('docker', ['logs', '-f', '--tail', '200', CONTAINER], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

pipeLines(logs.stdout);
pipeLines(logs.stderr);

logs.on('close', (code) => {
  if (code && code !== 0) {
    console.log(
      'warn:',
      JSON.stringify({
        app: 'crm-backend',
        name: 'api log tail stopped',
        data: { exitCode: code },
      }),
    );
  }
});

logs.on('error', (error) => {
  console.log(
    'error:',
    JSON.stringify({
      app: 'crm-backend',
      name: 'api log tail failed',
      data: { message: String(error) },
    }),
  );
});

process.on('SIGINT', () => logs.kill('SIGTERM'));
process.on('SIGTERM', () => logs.kill('SIGTERM'));
