'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SignInForm } from '@workspace/ui/components/forms/sign-in-form';
import { dashboardPath, useAuth } from '@/lib/auth-context';

export default function SignInPage() {
  const router = useRouter();
  const { session, role, roleResolved, signIn, isLoading, error } = useAuth();

  useEffect(() => {
    if (session && roleResolved) {
      router.replace(dashboardPath(role));
    }
  }, [router, role, roleResolved, session]);

  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-6">
      <SignInForm onSubmit={signIn} pending={isLoading} error={error} />
    </main>
  );
}
