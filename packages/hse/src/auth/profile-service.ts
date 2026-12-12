'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Files } from '@workspace/api-client';
import { filesControllerGetDownloadUrlV1Options } from '@workspace/api-client/tanstack';
import { authClient } from './auth-client';
import { requestHeaders } from '../mutation';
import '../api';

/**
 * The prefix of a logo that lives in the platform file storage.
 *
 * The user image of Better Auth holds a string. A logo uploaded through the
 * files service is private, so the profile keeps a reference to the stored
 * file (`file:<id>`) instead of a link that expires. Any other value is
 * treated as a plain image URL.
 */
export const PROFILE_LOGO_PREFIX = 'file:';

/** The identifier of the stored file behind a logo reference. */
export function profileLogoFileId(image?: string | null): string | undefined {
  if (!image?.startsWith(PROFILE_LOGO_PREFIX)) {
    return undefined;
  }
  const id = image.slice(PROFILE_LOGO_PREFIX.length);
  return id || undefined;
}

/** The reference that keeps a stored logo reachable from the profile. */
export function profileLogoReference(fileId: string): string {
  return `${PROFILE_LOGO_PREFIX}${fileId}`;
}

/** The message of a failed call, with a readable fallback. */
function errorText(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message;
  }
  return fallback;
}

/**
 * The signed link of a stored logo.
 *
 * The link of the file service is short-lived, so it is refreshed before it
 * expires. A logo that is a plain URL needs no request at all.
 */
export function useProfileLogoUrl(image?: string | null) {
  const fileId = profileLogoFileId(image);

  return useQuery({
    ...filesControllerGetDownloadUrlV1Options({
      path: { id: fileId ?? '' },
      headers: requestHeaders,
    }),
    enabled: Boolean(fileId),
    staleTime: 4 * 60 * 1000,
    refetchInterval: 4 * 60 * 1000,
    refetchIntervalInBackground: false,
  });
}

export type ProfileUpdateInput = {
  name: string;
  image?: string | null;
};

/**
 * Saves the profile of the signed-in member.
 *
 * The name and the logo are the two fields a member owns. The email address
 * is managed by the invitations of the platform and is never written here.
 */
export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProfileUpdateInput) => {
      const { data, error } = await authClient.updateUser({
        name: input.name,
        image: input.image,
      });

      if (error) {
        throw new Error(error.message ?? 'The profile could not be saved.');
      }

      return data;
    },
    onSuccess: async () => {
      // The session carries the name and the logo shown in the navigation, so
      // it is read again after every change.
      await queryClient.invalidateQueries({ queryKey: [{ _id: 'getSession' }] });
    },
  });
}

/** Uploads the logo of the signed-in member to the platform file storage. */
export function useUploadProfileLogoMutation() {
  return useMutation({
    mutationFn: async (file: File) => {
      const { data, error } = await Files.filesControllerUploadFileV1({
        body: { file },
        headers: requestHeaders,
      });

      if (error) {
        throw new Error(errorText(error, 'The logo could not be uploaded.'));
      }

      if (!data) {
        throw new Error('The logo could not be uploaded.');
      }

      return data;
    },
  });
}

/** Deletes an uploaded logo after the profile or organization stops referencing it. */
export function useDeleteProfileLogoMutation() {
  return useMutation({
    mutationFn: async (fileId: string) => {
      const { error } = await Files.filesControllerDeleteFileV1({
        path: { id: fileId },
        headers: requestHeaders,
      });

      if (error) {
        throw new Error(errorText(error, 'The previous logo could not be deleted.'));
      }
    },
  });
}

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

/**
 * Changes the password of the signed-in member.
 *
 * The other sessions of the member are closed, so a session that was copied
 * cannot outlive the password change.
 */
export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => {
      const { data, error } = await authClient.changePassword({
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        throw new Error(
          error.message ?? 'The password could not be changed.',
        );
      }

      return data;
    },
  });
}
