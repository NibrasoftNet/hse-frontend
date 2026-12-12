import { vi, type Mock } from 'vitest';

/**
 * The navigation double of the test environment.
 *
 * The workspace resolves `next` twice, so a mock declared in a single test
 * file would only reach the copy the application uses. The alias in the test
 * configuration points every copy at this module instead.
 */
export const push: Mock = vi.fn();
export const replace: Mock = vi.fn();
export const back: Mock = vi.fn();
export const forward: Mock = vi.fn();
export const refresh: Mock = vi.fn();
export const prefetch: Mock = vi.fn();

export function useRouter(): {
  push: Mock;
  replace: Mock;
  back: Mock;
  forward: Mock;
  refresh: Mock;
  prefetch: Mock;
} {
  return { push, replace, back, forward, refresh, prefetch };
}

export function useParams<T extends Record<string, string | string[]>>() {
  return { id: 'finding-1' } as unknown as T;
}

export function usePathname() {
  return '/';
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function useSelectedLayoutSegments() {
  return [];
}
