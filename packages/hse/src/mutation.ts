'use client';

import {
  useMutation,
  useQueryClient,
  type DefaultError,
  type MutationFunction,
} from '@tanstack/react-query';

/** The headers every request of the application carries. */
export const requestHeaders = { 'x-custom-lang': 'en' } as const;

/**
 * A mutation whose record is already known.
 *
 * The generated mutations take the whole request as their variables, so the
 * path of the record and the headers of the application are closed over here
 * and the caller only hands over the body of the request.
 */
export function useScopedMutation<
  TResponse,
  TRequest extends { body?: unknown },
  TBody = TRequest['body'],
>(
  options: { mutationFn?: MutationFunction<TResponse, TRequest> },
  request: (body: TBody) => NoInfer<TRequest>,
  invalidates: readonly string[] = [],
) {
  const queryClient = useQueryClient();

  return useMutation<TResponse, DefaultError, TBody>({
    mutationFn: (body, context) => options.mutationFn!(request(body), context),
    onSuccess: () => {
      for (const id of invalidates) {
        void queryClient.invalidateQueries({ queryKey: [{ _id: id }] });
      }
    },
  });
}
