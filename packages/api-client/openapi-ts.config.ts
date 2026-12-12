import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  input: process.env.OPENAPI_URL ?? 'http://localhost:5020/hse-docs.json',
  output: {
    path: 'src/client',
  },
  plugins: [
    '@hey-api/schemas',
    {
      enums: 'javascript',
      name: '@hey-api/typescript',
    },
    {
      asClass: true,
      name: '@hey-api/sdk',
      // The API wraps every REST payload in `{status, path, statusCode,
      // result}`, so the response is unwrapped by the client of the
      // application before it reaches a screen. The generated client
      // therefore neither validates nor transforms the response: the
      // transformation of the client always runs, and the payload of the
      // API stays the single source of truth.
      transformer: false,
      validator: false,
    },
    {
      name: '@tanstack/react-query',
      queryKeys: true,
      queryOptions: true,
    },
  ],
});
