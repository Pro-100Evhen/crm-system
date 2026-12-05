#!/bin/sh
set -e

# Після `docker compose down` анонімний volume node_modules зникає.
# Named volume + ця перевірка гарантують залежності без ручного npm install.
MARKER="node_modules/.deps-installed"

needs_install=0
if [ ! -d node_modules ] || [ ! -f node_modules/vite/package.json ]; then
  needs_install=1
elif [ ! -f "$MARKER" ]; then
  needs_install=1
elif [ -f package-lock.json ] && [ package-lock.json -nt "$MARKER" ]; then
  needs_install=1
fi

if [ "$needs_install" -eq 1 ]; then
  echo ">> Installing frontend dependencies (npm ci)..."
  npm ci
  touch "$MARKER"
fi

exec "$@"
