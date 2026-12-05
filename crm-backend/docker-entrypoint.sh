#!/bin/sh
set -e

# Bind-mount з хоста може мати root-власника — готуємо каталоги Laravel перед стартом процесу.
mkdir -p \
  storage/app/public \
  storage/framework/cache/data \
  storage/framework/sessions \
  storage/framework/views \
  storage/logs \
  bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true
chmod -R ug+rwx storage bootstrap/cache 2>/dev/null || true

# Named volume backend_vendor може відставати від composer.lock після git pull.
if [ ! -f vendor/autoload.php ] || [ ! -f vendor/composer/installed.json ] || [ composer.lock -nt vendor/composer/installed.json ]; then
  echo "composer install: syncing vendor with composer.lock..."
  composer install --no-interaction --prefer-dist
fi

exec "$@"
