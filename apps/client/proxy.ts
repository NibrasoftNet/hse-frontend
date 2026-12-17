import { NextResponse, type NextRequest } from 'next/server';

const publicPaths = new Set(['/sign-in', '/sign-up', '/accept-invitation']);
const sessionCookies = [
  '__Secure-better-auth.session_token',
  'better-auth.session_token',
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (publicPaths.has(pathname) || pathname === '/') {
    return NextResponse.next();
  }

  if (!sessionCookies.some((cookie) => request.cookies.has(cookie))) {
    const signInUrl = new URL('/sign-in', request.url);
    signInUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/:clientId/dashboard/:path*',
    '/:clientId/findings/:path*',
    '/:clientId/notifications/:path*',
    '/:clientId/queues/:path*',
    '/:clientId/profile/:path*',
  ],
};
