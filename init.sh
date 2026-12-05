#!/bin/bash
set -euo pipefail

echo "🚀 Начинаем установку CRM (Production-Ready Dev)..."

# --- .env файлы ---
if [ ! -f ./crm-backend/.env ]; then
  cp ./crm-backend/.env.example ./crm-backend/.env
  echo "📄 Создан crm-backend/.env из .env.example"
fi

if [ ! -f ./crm-frontend/.env ]; then
  cp ./crm-frontend/.env.example ./crm-frontend/.env
  echo "📄 Создан crm-frontend/.env из .env.example"
fi

sync_env_from_example() {
  local example_path="$1"
  local env_path="$2"

  if [ ! -f "${example_path}" ] || [ ! -f "${env_path}" ]; then
    return 0
  fi

  echo "🔄 Синхронизация недостающих переменных: $(basename "${env_path}") ← $(basename "${example_path}")"

  while IFS= read -r line || [ -n "${line}" ]; do
    if [[ "${line}" =~ ^[[:space:]]*# ]] || [[ -z "${line//[[:space:]]/}" ]]; then
      continue
    fi
    if [[ "${line}" != *=* ]]; then
      continue
    fi

    local key="${line%%=*}"
    key="${key#"${key%%[![:space:]]*}"}"
    key="${key%"${key##*[![:space:]]}"}"

    if ! grep -q "^${key}=" "${env_path}" 2>/dev/null; then
      printf '%s\n' "${line}" >> "${env_path}"
      echo "   ➕ ${key}"
    fi
  done < "${example_path}"
}

sync_env_from_example ./crm-backend/.env.example ./crm-backend/.env
sync_env_from_example ./crm-frontend/.env.example ./crm-frontend/.env

if [ ! -f ./crm-backend/.env.testing ]; then
  cp ./crm-backend/.env.testing.example ./crm-backend/.env.testing
  echo "📄 Файл .env.testing создан из примера, пожалуйста, заполните в нем данные для подключения к БД"
fi

# --- Сборка и запуск контейнеров ---
docker compose up -d --build

wait_for_db() {
  echo "⏳ Ожидание готовности MySQL..."
  until docker exec crm_system_db mysqladmin ping -h 127.0.0.1 -uroot -proot --silent 2>/dev/null; do
    sleep 2
  done
  echo "✅ MySQL готова"
}

wait_for_backend() {
  echo "⏳ Ожидание готовности Laravel backend..."
  until docker exec crm_system_backend php artisan --version >/dev/null 2>&1; do
    sleep 2
  done
  echo "✅ Backend готов"
}

wait_for_db
wait_for_backend

TEST_DB_NAME=$(grep -E '^DB_DATABASE=' ./crm-backend/.env.testing | cut -d= -f2- || true)
TEST_DB_USER=$(grep -E '^DB_USERNAME=' ./crm-backend/.env.testing | cut -d= -f2- || true)
TEST_DB_PASSWORD=$(grep -E '^DB_PASSWORD=' ./crm-backend/.env.testing | cut -d= -f2- || true)

if [ -z "${TEST_DB_NAME}" ] || [ "${TEST_DB_NAME}" = "crm_business" ]; then
  TEST_DB_NAME="crm_business_test"
fi
if [ -z "${TEST_DB_USER}" ] || [ "${TEST_DB_USER}" = "your_db_username" ]; then
  TEST_DB_USER="root"
fi
if [ -z "${TEST_DB_PASSWORD}" ] || [ "${TEST_DB_PASSWORD}" = "your_db_password" ]; then
  TEST_DB_PASSWORD="root"
fi

echo "🧪 Создание тестовой БД (${TEST_DB_NAME})..."
docker exec crm_system_db sh -lc "mysql -u ${TEST_DB_USER} -p${TEST_DB_PASSWORD} -e \"CREATE DATABASE IF NOT EXISTS ${TEST_DB_NAME};\""

echo "📦 Установка Composer-пакетов..."
docker exec crm_system_backend composer install --no-interaction --prefer-dist

echo "🔑 Генерация APP_KEY (если отсутствует)..."
if ! grep -qE '^APP_KEY=base64:.+' ./crm-backend/.env; then
  docker exec crm_system_backend php artisan key:generate --force --no-interaction
else
  echo "   APP_KEY уже задан — пропускаем"
fi

echo "   Подготовка таблиц кэша и сессий..."
docker exec crm_system_backend php artisan cache:table || true
docker exec crm_system_backend php artisan session:table || true

echo "🗄️  Миграции базы данных..."
MIGRATIONS_EXIST=$(
  docker exec crm_system_db mysql -uroot -proot -N -e \
    "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='crm_business' AND table_name='migrations';" \
    2>/dev/null || echo "0"
)

if [ "${MIGRATIONS_EXIST}" = "0" ]; then
  echo "   Первый запуск → migrate:fresh --seed"
  docker exec crm_system_backend php artisan migrate:fresh --seed --force
else
  if [ -t 0 ]; then
    read -r -p "   Выполнить migrate:fresh (удалит все данные)? [y/N] " ans
  else
    ans="N"
  fi
  if [[ "${ans:-N}" =~ ^[Yy]$ ]]; then
    docker exec crm_system_backend php artisan migrate:fresh --seed --force
  else
    docker exec crm_system_backend php artisan migrate --force
  fi
fi

echo "🧹 Очистка кэшей Laravel..."
docker exec crm_system_backend php artisan config:clear
docker exec crm_system_backend php artisan route:clear
docker exec crm_system_backend php artisan view:clear
docker exec crm_system_backend php artisan storage:link --force 2>/dev/null || true

echo "-------------------------------------------------------"
echo "✅ Установка завершена"
echo "-------------------------------------------------------"
echo ""
echo "🌍 Ссылки для доступа:"
echo "👉 API (Laravel):  http://localhost:8000"
echo "👉 Frontend (Vite): http://localhost:5173"
echo "👉 Reverb (WS):     ws://localhost:8080"
echo ""
echo "📋 Полезные команды:"
echo "   docker exec -it crm_system_backend sh"
echo "   docker logs -f crm_system_backend"
echo "   docker logs -f crm_system_reverb"
echo "-------------------------------------------------------"
