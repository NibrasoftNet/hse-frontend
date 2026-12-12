import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card';

export default function SignUpPage() {
  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Invitation required</CardTitle>
          <CardDescription>
            Public account registration is disabled for the QAFCO HSE platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          <p>Use the secure link in your invitation email to activate your account.</p>
          <p className="mt-4">
            <Link className="text-primary underline" href="/accept-invitation">
              I have an invitation
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
