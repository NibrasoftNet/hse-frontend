'use client';

import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@workspace/ui/components/alert';
import { Badge } from '@workspace/ui/components/badge';
import { Button } from '@workspace/ui/components/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@workspace/ui/components/card';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { PasswordInput, PasswordRequirements } from '@workspace/ui/components/forms/password-input';

export type InvitationDetails = {
  email: string;
  role: string;
  status: string;
  expiresAt: string | Date;
};

export type SignUpFormProps = {
  token: string;
  invitation?: InvitationDetails;
  onSubmit: (input: { token: string; password: string; name?: string }) => Promise<void>;
  pending?: boolean;
  error?: string;
};

export function SignUpForm({
  token,
  invitation,
  onSubmit,
  pending = false,
  error,
}: SignUpFormProps) {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');

  return (
    <Card className="w-full max-w-md border-border shadow-sm">
      <CardHeader>
        <CardTitle className="text-xl">Activate your invitation</CardTitle>
        <CardDescription>
          Set your password to join the QAFCO HSE Findings Management Platform.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={async (event) => {
            event.preventDefault();
            await onSubmit({ token, password, name: name || undefined });
          }}
        >
          {invitation ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span>{invitation.email}</span>
              <Badge variant="secondary">{invitation.role}</Badge>
              <Badge variant={invitation.status === 'pending' ? 'outline' : 'destructive'}>
                {invitation.status}
              </Badge>
            </div>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Invitation unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Your name</Label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={pending}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-password">Create password</Label>
            <PasswordInput
              id="new-password"
              name="new-password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={pending}
            />
            <PasswordRequirements />
            <p className="text-muted-foreground text-xs">
              Existing users enter their current password.
            </p>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? 'Activating…' : 'Activate account'}
          </Button>
          <p className="text-muted-foreground text-center text-xs">
            Already activated? <a className="text-primary underline" href="/sign-in">Sign in</a>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
