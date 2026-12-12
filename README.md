# QAFCO HSE frontend

This Next.js monorepo contains the web application for the QAFCO HSE Findings Management Platform.

## Start local development

1. Copy the frontend environment example:

   ```bash
   cp apps/web/.env.example apps/web/.env.local
   ```

2. Install dependencies and start the application:

   ```bash
   pnpm install
   pnpm dev
   ```

3. Open `http://localhost:4002`.

The frontend expects the backend at `http://localhost:5020`. Change `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_BETTER_AUTH_URL` in `apps/web/.env.local` if your backend uses another address.

## Verify the frontend

Run these checks from the `hse-frontend` directory:

```bash
# TypeScript checks
pnpm typecheck

# Lint all workspace packages
pnpm lint

# Production build
pnpm build
```

Build the standalone Docker image and run it on port 4002:

```bash
docker build -t hse-frontend:local .
docker run --rm -p 4002:4002 hse-frontend:local
```

## Adding components

To add components to your app, run the following command at the root of your `web` app:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button"
```
