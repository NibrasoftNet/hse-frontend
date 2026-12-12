'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { Files } from '@workspace/api-client';
import {
  filesControllerGetDownloadUrlV1Options,
  filesControllerUploadFileV1Mutation,
} from '@workspace/api-client/tanstack';
import { requestHeaders } from './mutation';
import './api';

export type UploadedFileSummary = {
  id: string;
  mimeType: string;
  originalName?: string | null;
  size?: number | null;
};

export type DownloadLink = {
  url: string;
  expiresIn: number;
};

/**
 * Uploads one file to the private S3 disk through the backend. The backend
 * records the metadata and returns the public summary of the stored object.
 */
export function useUploadEvidence() {
  return useMutation(filesControllerUploadFileV1Mutation());
}

/**
 * Requests a short-lived signed download link for a stored file. The link
 * expires after `expiresIn` seconds and is never cached by the client.
 */
export function useDownloadLink(fileId?: string) {
  return useQuery({
    ...filesControllerGetDownloadUrlV1Options({
      path: { id: fileId ?? '' },
      headers: requestHeaders,
    }),
    enabled: Boolean(fileId),
    staleTime: 0,
  });
}

/**
 * Reads a short-lived signed download link for a stored file.
 *
 * The link is requested on demand, so it is never held by the cache of the
 * client.
 */
export async function getDownloadLink(
  fileId: string,
): Promise<DownloadLink> {
  const { data } = await Files.filesControllerGetDownloadUrlV1({
    path: { id: fileId },
    headers: requestHeaders,
  });

  return data as DownloadLink;
}

/**
 * Opens a stored file in a new tab. The signed URL is fetched on demand so
 * the browser never holds a long-lived object URL.
 */
export async function openStoredFile(fileId: string): Promise<void> {
  const { url } = await getDownloadLink(fileId);
  window.open(url, '_blank', 'noopener,noreferrer');
}
