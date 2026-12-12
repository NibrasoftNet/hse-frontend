# syntax=docker/dockerfile:1

FROM node:26.5.0-alpine AS dependencies
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/eslint-config/package.json ./packages/eslint-config/package.json
COPY packages/typescript-config/package.json ./packages/typescript-config/package.json
RUN npm install --global pnpm@11.25.0 \
    && pnpm install --frozen-lockfile

FROM dependencies AS build
COPY . .
RUN pnpm build

FROM node:26.5.0-alpine AS runtime
LABEL org.opencontainers.image.title="QAFCO HSE Frontend"
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=4002
WORKDIR /app
RUN addgroup --system --gid 1001 appgroup \
    && adduser --system --uid 1001 --ingroup appgroup appuser
COPY --from=build --chown=1001:1001 /app/apps/web/.next/standalone ./
COPY --from=build --chown=1001:1001 /app/apps/web/.next/static ./apps/web/.next/static
USER appuser
EXPOSE 4002
CMD ["node", "apps/web/server.js"]
