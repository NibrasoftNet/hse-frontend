"use client"

import * as React from "react"
import { cn } from "cn"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PasswordInput,
  PasswordRequirements,
} from "@workspace/ui/components/forms/password-input"
import { LogoUploadArea } from "@workspace/ui/components/logo-upload-area"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { useAuth } from "@workspace/hse/auth-context"
import {
  profileLogoReference,
  useChangePasswordMutation,
  useUpdateProfileMutation,
  useUploadProfileLogoMutation,
} from "@workspace/hse/profile-service"

/** The shortest password the platform accepts. */
const MINIMUM_PASSWORD_LENGTH = 8

/** The largest logo the browser sends to the platform. */
const MAXIMUM_LOGO_SIZE = 5 * 1024 * 1024

type ProfilePageProps = {
  className?: string
}

/**
 * The profile of the signed-in member.
 *
 * The screen has two tabs. The first one holds the fields the member owns:
 * the name and the logo. The email address belongs to the invitations of the
 * platform, so it is shown but never edited here. The second tab changes the
 * password of the member.
 */
export function ProfilePage({ className }: ProfilePageProps) {
  const { session } = useAuth()
  const user = session?.user

  const [name, setName] = React.useState(user?.name ?? "")
  const [logoFile, setLogoFile] = React.useState<File | null>(null)
  const [logoPreview, setLogoPreview] = React.useState<string | null>(null)
  const [removeLogo, setRemoveLogo] = React.useState(false)
  const [profileError, setProfileError] = React.useState<string | null>(null)
  const [profileSaved, setProfileSaved] = React.useState(false)

  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const updateProfile = useUpdateProfileMutation()
  const uploadLogo = useUploadProfileLogoMutation()

  // The name follows the session, so a change saved elsewhere is shown here.
  React.useEffect(() => {
    setName(user?.name ?? "")
  }, [user?.name])

  const currentLogo = user?.image ?? null

  // The preview of a chosen logo is a temporary object URL, so it is released
  // when it is replaced or when the screen is left.
  React.useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview)
    }
  }, [logoPreview])

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    setProfileError(null)
    setProfileSaved(false)

    if (!file) {
      setLogoFile(null)
      setLogoPreview(null)
      return
    }

    if (!file.type.startsWith("image/")) {
      setProfileError("The logo must be an image file.")
      event.target.value = ""
      return
    }

    if (file.size > MAXIMUM_LOGO_SIZE) {
      setProfileError("The logo must be smaller than 5 MB.")
      event.target.value = ""
      return
    }

    setLogoFile(file)
    setRemoveLogo(false)
    setLogoPreview(URL.createObjectURL(file))
  }

  const handleRemoveLogo = () => {
    setLogoFile(null)
    setLogoPreview(null)
    setRemoveLogo(true)
  }

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setProfileError(null)
    setProfileSaved(false)

    if (!name.trim()) {
      setProfileError("The name of the member cannot be empty.")
      return
    }

    try {
      let image: string | null = currentLogo

      if (removeLogo) {
        image = null
      } else if (logoFile) {
        const uploaded = await uploadLogo.mutateAsync(logoFile)
        image = profileLogoReference(uploaded.id)
      }

      await updateProfile.mutateAsync({ name: name.trim(), image })
      setLogoFile(null)
      setLogoPreview(null)
      setRemoveLogo(false)
      setProfileSaved(true)
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "The profile could not be saved."
      )
    }
  }

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [passwordError, setPasswordError] = React.useState<string | null>(null)
  const [passwordSaved, setPasswordSaved] = React.useState(false)

  const changePassword = useChangePasswordMutation()

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setPasswordError(null)
    setPasswordSaved(false)

    if (!currentPassword) {
      setPasswordError("Enter the password of the member.")
      return
    }

    if (newPassword.length < MINIMUM_PASSWORD_LENGTH) {
      setPasswordError(
        `The new password must have at least ${MINIMUM_PASSWORD_LENGTH} characters.`
      )
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("The new password and its confirmation do not match.")
      return
    }

    if (newPassword === currentPassword) {
      setPasswordError("The new password must differ from the current one.")
      return
    }

    try {
      await changePassword.mutateAsync({ currentPassword, newPassword })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      setPasswordSaved(true)
    } catch (error) {
      setPasswordError(
        error instanceof Error
          ? error.message
          : "The password could not be changed."
      )
    }
  }

  const busy = updateProfile.isPending || uploadLogo.isPending

  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <Tabs defaultValue="profile" className="gap-4">
        <TabsList>
          <TabsTrigger value="profile">Profile details</TabsTrigger>
          <TabsTrigger value="password">Change password</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Profile details</CardTitle>
              <CardDescription>
                The name and the logo shown to everybody who works with you.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="flex flex-col gap-6"
                onSubmit={handleSaveProfile}
                noValidate
              >
                {profileError ? (
                  <Alert variant="destructive">
                    <AlertTitle>The profile was not saved</AlertTitle>
                    <AlertDescription>{profileError}</AlertDescription>
                  </Alert>
                ) : null}

                {profileSaved ? (
                  <Alert>
                    <AlertTitle>The profile was saved</AlertTitle>
                    <AlertDescription>
                      Your name and your logo are up to date.
                    </AlertDescription>
                  </Alert>
                ) : null}

                <div className="grid gap-3">
                  <LogoUploadArea
                    id="profile-logo"
                    label="Profile logo"
                    inputRef={fileInputRef}
                    imageUrl={logoPreview ?? (removeLogo ? null : currentLogo)}
                    fileName={logoFile?.name}
                    description={
                      logoFile
                        ? "This image will be uploaded when you save your profile."
                        : "Choose an image file up to 5 MB."
                    }
                    disabled={busy}
                    onChange={handleFileChange}
                  />
                  {currentLogo || logoFile ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="w-fit"
                      disabled={busy}
                      onClick={handleRemoveLogo}
                    >
                      Remove logo
                    </Button>
                  ) : null}
                </div>

                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="profile-name">Name</FieldLabel>
                    <Input
                      id="profile-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="profile-email">Email</FieldLabel>
                    <Input
                      id="profile-email"
                      type="email"
                      value={user?.email ?? ""}
                      readOnly
                      disabled
                      autoComplete="email"
                    />
                    <FieldDescription>
                      The email address belongs to the invitation of the
                      platform and cannot be changed here. Ask an administrator
                      to move the account to another address.
                    </FieldDescription>
                  </Field>
                </FieldGroup>

                <div>
                  <Button type="submit" disabled={busy}>
                    {busy ? "Saving…" : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="password">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Change password</CardTitle>
              <CardDescription>
                The new password replaces the current one and closes the other
                sessions of the member.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="flex flex-col gap-6"
                onSubmit={handleChangePassword}
                noValidate
              >
                {passwordError ? (
                  <Alert variant="destructive">
                    <AlertTitle>The password was not changed</AlertTitle>
                    <AlertDescription>{passwordError}</AlertDescription>
                  </Alert>
                ) : null}

                {passwordSaved ? (
                  <Alert>
                    <AlertTitle>The password was changed</AlertTitle>
                    <AlertDescription>
                      Use the new password the next time you sign in.
                    </AlertDescription>
                  </Alert>
                ) : null}

                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="current-password">
                      Current password
                    </FieldLabel>
                    <PasswordInput
                      id="current-password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      autoComplete="current-password"
                      required
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="new-password">New password</FieldLabel>
                    <PasswordInput
                      id="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={MINIMUM_PASSWORD_LENGTH}
                      maxLength={128}
                      required
                    />
                    <PasswordRequirements />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="confirm-password">
                      Confirm new password
                    </FieldLabel>
                    <PasswordInput
                      id="confirm-password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      autoComplete="new-password"
                      minLength={MINIMUM_PASSWORD_LENGTH}
                      maxLength={128}
                      required
                    />
                  </Field>
                </FieldGroup>

                <div>
                  <Button type="submit" disabled={changePassword.isPending}>
                    {changePassword.isPending ? "Changing…" : "Change password"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
