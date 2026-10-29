# Rice Mill CRM web app as a container (Cloud Run).
# next.config.ts sets output: "export", so the build is plain files in out/, served by nginx.

FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# NEXT_PUBLIC_* values are written into the browser code at build time; the
# running container cannot change them. A build without one would quietly send
# every API call to the Render backend, so it stops here instead.
ARG NEXT_PUBLIC_API_BASE_URL
RUN test -n "$NEXT_PUBLIC_API_BASE_URL" || { echo "Build argument NEXT_PUBLIC_API_BASE_URL is required." >&2; exit 1; }
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
RUN npm run build

# Runs as an unprivileged user and listens on 8080.
FROM nginxinc/nginx-unprivileged:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080
