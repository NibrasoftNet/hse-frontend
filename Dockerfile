# syntax=docker/dockerfile:1

FROM node:26.5.0-alpine AS base
RUN apk add --no-cache libc6-compat \
    && npm install --global pnpm@11.25.0
WORKDIR /app

FROM base AS pruner
ARG APP_NAME
RUN npm install --global turbo@2.11.13
COPY . .
RUN case "$APP_NAME" in \
      client|contractor|super-admin) ;; \
      *) echo "Unsupported APP_NAME: $APP_NAME" >&2; exit 1 ;; \
    esac \
    && turbo prune "$APP_NAME" --docker

FROM base AS installer
COPY --from=pruner /app/out/json/ ./
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN pnpm install --frozen-lockfile

FROM installer AS builder
ARG APP_NAME
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_BETTER_AUTH_URL
ARG NEXT_PUBLIC_CLIENT_URL
ARG NEXT_PUBLIC_CONTRACTOR_URL
ARG NEXT_PUBLIC_SUPER_ADMIN_URL
ARG NEXT_PUBLIC_FIREBASE_API_KEY
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID
ARG NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
ARG NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
ARG NEXT_PUBLIC_FIREBASE_APP_ID
ARG NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
ARG NEXT_PUBLIC_FIREBASE_VAPID_KEY
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_BETTER_AUTH_URL=${NEXT_PUBLIC_BETTER_AUTH_URL} \
    NEXT_PUBLIC_CLIENT_URL=${NEXT_PUBLIC_CLIENT_URL} \
    NEXT_PUBLIC_CONTRACTOR_URL=${NEXT_PUBLIC_CONTRACTOR_URL} \
    NEXT_PUBLIC_SUPER_ADMIN_URL=${NEXT_PUBLIC_SUPER_ADMIN_URL} \
    NEXT_PUBLIC_FIREBASE_API_KEY=${NEXT_PUBLIC_FIREBASE_API_KEY} \
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN} \
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=${NEXT_PUBLIC_FIREBASE_PROJECT_ID} \
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=${NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET} \
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=${NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID} \
    NEXT_PUBLIC_FIREBASE_APP_ID=${NEXT_PUBLIC_FIREBASE_APP_ID} \
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=${NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID} \
    NEXT_PUBLIC_FIREBASE_VAPID_KEY=${NEXT_PUBLIC_FIREBASE_VAPID_KEY}
COPY --from=pruner /app/out/full/ ./
RUN pnpm exec turbo run build --filter="${APP_NAME}"

FROM node:26.5.0-alpine AS runtime
ARG APP_NAME=client
ARG APP_PORT=4003
LABEL org.opencontainers.image.title="QAFCO HSE ${APP_NAME} Frontend"
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=${APP_PORT} \
    APP_NAME=${APP_NAME}
WORKDIR /app
RUN addgroup --system --gid 1001 appgroup \
    && adduser --system --uid 1001 --ingroup appgroup appuser
COPY --from=builder --chown=1001:1001 /app/apps/${APP_NAME}/.next/standalone ./
COPY --from=builder --chown=1001:1001 /app/apps/${APP_NAME}/.next/static ./apps/${APP_NAME}/.next/static
COPY --from=builder --chown=1001:1001 /app/apps/${APP_NAME}/public ./apps/${APP_NAME}/public
USER appuser
EXPOSE ${APP_PORT}
CMD ["sh", "-c", "exec node apps/$APP_NAME/server.js"]
