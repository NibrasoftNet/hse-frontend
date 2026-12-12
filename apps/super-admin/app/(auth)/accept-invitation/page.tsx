'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SignUpForm } from '@workspace/ui/components/forms/sign-up-form';
import { Skeleton } from '@workspace/ui/components/skeleton';
import { useInvitationPreviewQuery } from '@workspace/hse/auth-service';
import { useAuth } from '@/lib/auth-context';
import { errorMessage } from '@/lib/api-errors';

function AcceptInvitationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { acceptInvitation, isLoading } = useAuth();
  const invitationQuery = useInvitationPreviewQuery(token);

  if (!token) {
    return (
      <main className="bg-muted flex min-h-svh items-center justify-center p-6">
        <p>Add your invitation token to the URL to activate your account.</p>
      </main>
    );
  }

  if (invitationQuery.isLoading) {
    return <Skeleton className="h-96 w-full max-w-md" />;
  }

  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-6">
      <SignUpForm
        token={token}
        invitation={invitationQuery.data}
        pending={isLoading}
        error={invitationQuery.error ? errorMessage(invitationQuery.error) : undefined}
        onSubmit={async (input) => {
          await acceptInvitation(input);
          router.replace('/sign-in');
        }}
      />
    </main>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full max-w-md" />}>
      <AcceptInvitationContent />
    </Suspense>
  );
}
