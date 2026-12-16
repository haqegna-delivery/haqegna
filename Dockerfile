# Combined public and admin deployment. Each app also has a standalone Dockerfile.
FROM node:24-alpine AS public
WORKDIR /build
ENV NEXT_TELEMETRY_DISABLED=1
COPY apps/public_web/package*.json ./
RUN npm ci
COPY apps/public_web/ ./
RUN npm run build

FROM node:24-alpine AS admin
WORKDIR /build
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_ADMIN_BASE_PATH=/admin
COPY apps/admin_web/package*.json ./
RUN npm ci
COPY apps/admin_web/ ./
RUN npm run build

FROM golang:1.26-alpine AS router
COPY infra/web/main.go /src/main.go
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /router /src/main.go

FROM node:24-alpine
WORKDIR /srv
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
RUN apk upgrade --no-cache && apk add --no-cache postgresql-client
COPY infra/web/readiness.cjs ./
COPY --from=public --chown=node:node /build/.next/standalone ./public
COPY --from=public --chown=node:node /build/.next/static ./public/.next/static
COPY --from=public --chown=node:node /build/public ./public/public
COPY --from=admin --chown=node:node /build/.next/standalone ./admin
COPY --from=admin --chown=node:node /build/.next/static ./admin/.next/static
COPY --from=admin --chown=node:node /build/public ./admin/public
COPY --from=router /router /srv/router
USER node
EXPOSE 3000
CMD ["/srv/router"]
