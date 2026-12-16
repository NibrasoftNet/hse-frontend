import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { proxy } from '../proxy';

describe('super-admin route proxy', () => {
  it('allows a request with the secure Better Auth session cookie', () => {
    const request = new NextRequest(
      'https://hse-superadmin.nibrasoft.com/dashboard/admin',
      {
        headers: {
          cookie: '__Secure-better-auth.session_token=session-token',
        },
      }
    );

    const response = proxy(request);

    expect(response.headers.get('x-middleware-next')).toBe('1');
  });

  it('redirects an unauthenticated dashboard request to sign-in', () => {
    const request = new NextRequest(
      'https://hse-superadmin.nibrasoft.com/dashboard/admin'
    );

    const response = proxy(request);

    expect(response.headers.get('location')).toBe(
      'https://hse-superadmin.nibrasoft.com/sign-in?next=%2Fdashboard%2Fadmin'
    );
  });
});
