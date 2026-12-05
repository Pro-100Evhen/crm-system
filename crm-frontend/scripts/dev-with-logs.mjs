#!/usr/bin/env node
/**
 * Starts Vite + backend structured log tail in one IDE terminal.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const children = [];

function start(name, command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: 'inherit',
    shell: false,
    ...options,
  });
  child.on('exit', (code, signal) => {
    if (signal) return;
    if (code && code !== 0) {
      shutdown(code ?? 1);
    }
  });
  children.push(child);
  return child;
}

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const viteExtraArgs = process.argv.slice(2);
start('vite', process.platform === 'win32' ? 'npm.cmd' : 'npm', [
  'run',
  'dev:vite',
  '--',
  ...viteExtraArgs,
]);
start('api-logs', process.execPath, [path.join(__dirname, 'tail-api-logs.mjs')]);
