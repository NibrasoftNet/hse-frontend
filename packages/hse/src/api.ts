import { client } from '@workspace/api-client/client';
import { unwrap } from './api-errors';

client.setConfig({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5020',
  credentials: 'include',
  headers: {
    'x-custom-lang': 'en',
  },
  // The backend wraps every successful payload in `{status, path, statusCode,
  // result}` while the generated contract types describe the bare payload.
  // Unwrapping here keeps the runtime shape aligned with the generated types.
  responseTransformer: async (data: unknown) => unwrap(data),
});

client.interceptors.error.use((error, response) => {
  if (error && typeof error === 'object') {
    Object.assign(error, { status: response?.status });
  } else if (response) {
    return { message: response.statusText, status: response.status };
  }
  return error;
});

export { client };
