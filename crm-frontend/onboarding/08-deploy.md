# 08. Збірка та розгортання

Production-збірка фронтенду — статичні файли в `dist/`, що віддає Nginx/CDN і проксують API на Laravel.

## Перед релізом

```bash
cd crm-frontend
npm ci               # або npm install — за політикою команди
npm run lint
npm test
npm run build
```

Успішний `build` = `tsc -b` без помилок + Vite bundle у `dist/`.

Перевірка локально:

```bash
npm run preview
```

## Змінні середовища (build time)

Vite вбудовує лише змінні з префіксом `VITE_` на етапі **build**:

| Змінна              | Призначення            |
| ------------------- | ---------------------- |
| `VITE_API_BASE_URL` | URL API (HTTPS у prod) |
| `VITE_PUSHER_*`     | Reverb / Echo для чату |

Шаблон: `.env.example`. На CI задавайте secrets/env для production URL **до** `npm run build`.

> Не комітьте реальні `.env` у git.

## Варіант A: статичний хостинг

1. `npm run build`
2. Опублікувати вміст `dist/` (S3+CloudFront, Netlify, Nginx static root, …)
3. **SPA fallback:** усі невідомі шляхи → `index.html` (інакше F5 на `/admin/schedule` дасть 404)

Приклад Nginx:

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

4. API на окремому домені/піддомені — CORS + Sanctum stateful domains.

## Варіант B: Docker (monorepo)

У `docker-compose.yml` сервіс `frontend` — **dev** (`npm run dev`).

Production-образ:

```bash
cd crm-frontend
docker build -f Dockerfile.prod \
  --build-arg VITE_API_BASE_URL=https://api.example.com \
  --build-arg VITE_PUSHER_APP_KEY=your_key \
  --build-arg VITE_PUSHER_HOST=ws.example.com \
  --build-arg VITE_PUSHER_PORT=443 \
  --build-arg VITE_PUSHER_SCHEME=https \
  -t crm-frontend:prod .
docker run -p 8080:80 crm-frontend:prod
```

Файли: `Dockerfile.prod`, `nginx.conf` (SPA fallback → `index.html`).

Після зміни lockfile dev-контейнера: `docker compose up -d --build frontend`.

## Post-deploy smoke test

- [ ] `GET /sanctum/csrf-cookie` — 204/200
- [ ] Login / logout
- [ ] Admin dashboard завантажує stats
- [ ] `/admin/schedule` — lessons без CORS помилок
- [ ] Чат: WebSocket connect (Reverb доступний з браузера)
- [ ] `public/locales/uk/translation.json` — 200
- [ ] Ролі: teacher не заходить на `/admin` (403 або redirect)

## Продуктивність

- Lazy routes вже для Admin / Teacher / Communication — при зміні chunks переглядайте `npm run build` output.
- Великі залежності (calendar) — не імпортуйте в кореневий chunk без потреби.

## Монорепо

Повний стек (API, MySQL, queue, Reverb) — кореневий [README.md](../../README.md) та `./init.sh`.

Фронтенд-онбординг — [onboarding/README.md](./README.md).
