# 1. függőségek
FROM node:22-alpine AS fuggosegek
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2. fordítás: adatellenőrzés, majd statikus oldalak az out/ mappába
FROM node:22-alpine AS forditas
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=fuggosegek /app/node_modules ./node_modules
COPY . .
RUN npm test && npm run build

# 3. kiszolgálás: csak nginx és a kész fájlok
FROM nginx:stable-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=forditas /app/out /usr/share/nginx/html
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO /dev/null http://127.0.0.1:3000/api/health || exit 1
