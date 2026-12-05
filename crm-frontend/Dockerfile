FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

COPY . .

EXPOSE 5173

ENTRYPOINT ["docker-entrypoint.sh"]
# --host пробрасывается в vite через dev-with-logs.mjs; host: true также в vite.config.ts
CMD ["npm", "run", "dev", "--", "--host"]
