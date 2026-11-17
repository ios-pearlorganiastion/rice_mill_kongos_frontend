# Rice Mill CRM web app as a container (Cloud Run).
# next.config.ts sets output: "export", so the build is plain files in out/, served by nginx.

FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

COPY . .

# NEXT_PUBLIC_* values are written into the browser code at build time; the
# running container cannot change them. Use the same backend as lib/axios.ts
# unless a different API URL is explicitly provided at build time.
ARG NEXT_PUBLIC_API_BASE_URL=https://rice-mill-kongos-backend.onrender.com
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
RUN npm run build

# Runs as an unprivileged user and listens on Render's default web-service port.
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 10000
