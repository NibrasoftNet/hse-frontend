'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SignInForm } from '@workspace/ui/components/forms/sign-in-form';
import { useAuth } from '@workspace/hse/auth-context';

export default function SignInPage() {
  const router = useRouter();
  const { session, organizations, roleResolved, signIn, isLoading, error } =
    useAuth();

  useEffect(() => {
    if (!session || !roleResolved) return;
    const organizationId =
      session.session.activeOrganizationId ?? organizations[0]?.id;
    if (organizationId) {
      router.replace(`/${organizationId}/analytics/contractor`);
    }
  }, [organizations, router, roleResolved, session]);

  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-6">
      <SignInForm onSubmit={signIn} pending={isLoading} error={error} />
    </main>
  );
}
