"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@workspace/api-client/client"
import {
  adminUsersControllerActivateV1Mutation,
  adminUsersControllerCreateV1Mutation,
  adminUsersControllerDeactivateV1Mutation,
  adminUsersControllerListV1Options,
  adminUsersControllerUpdateV1Mutation,
  findingsCategoriesControllerActivateV1Mutation,
  findingsCategoriesControllerCreateV1Mutation,
  findingsCategoriesControllerDeactivateV1Mutation,
  findingsCategoriesControllerListV1Options,
  findingsCategoriesControllerUpdateV1Mutation,
  invitationsControllerCreateV1Mutation,
  invitationsControllerFindAllV1Options,
  invitationsControllerResendV1Mutation,
  invitationsControllerRevokeV1Mutation,
  projectsControllerCreateV1Mutation,
  projectsControllerFindAllV1Options,
  projectsControllerRemoveV1Mutation,
  projectsControllerUpdateV1Mutation,
} from "@workspace/api-client/tanstack"
import type {
  CreateAdminUserDto,
  CreateFindingCategoryDto,
  CreateProjectDto,
  CreateProjectInvitationDto,
  FindingCategoryDto,
  ProjectDto,
  ProjectInvitationDto,
  UpdateAdminUserDto,
  UpdateFindingCategoryDto,
  UpdateProjectDto,
} from "@workspace/api-client"
import { requestHeaders, useScopedMutation } from "./mutation"
import "./api"

/**
 * A member row returned by the administrative user listing.
 *
 * The endpoint loads the user and the organization behind the membership, so
 * the row carries both relations.
 */
export type AdminMember = {
  id: string
  userId: string
  organizationId: string
  role: string
  createdAt: string
  user?: {
    id?: string
    name?: string
    email?: string
    active?: boolean
  } | null
  organization?: {
    id?: string
    name?: string
    type?: string
  } | null
}

export type AdminOrganization = {
  id: string
  name: string
  slug: string
  type: "client" | "contractor"
  active: boolean
  logo: string | null
  createdAt: string
}

export type AdminOrganizationInput = {
  name: string
  slug: string
  type: "client" | "contractor"
}

type AdminOrganizationPage = {
  data: AdminOrganization[]
  meta: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
  }
}

async function requestAdminOrganizations<T>(
  method: "GET" | "POST" | "PATCH",
  url: string,
  body?: Record<string, unknown>,
): Promise<T> {
  return client.request({
    method,
    url,
    body,
    headers: requestHeaders,
    throwOnError: true,
    responseStyle: "data",
  }) as Promise<T>
}

export function useAdminOrganizations() {
  return useQuery({
    queryKey: ["adminOrganizations"],
    queryFn: () =>
      requestAdminOrganizations<AdminOrganization[]>(
        "GET",
        "/api/v1/admin/organizations",
      ),
  })
}

export function useAdminOrganizationsPaginated(page: number) {
  return useQuery({
    queryKey: ["adminOrganizationsPaginated", page],
    queryFn: () =>
      requestAdminOrganizations<AdminOrganizationPage>(
        "GET",
        `/api/v1/admin/organizations/paginated?page=${page}&limit=20`,
      ),
  })
}

export function useAdminOrganizationMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      url: string
      method: "POST" | "PATCH"
      body?: Record<string, unknown>
    }) => requestAdminOrganizations(input.method, input.url, input.body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["adminOrganizations"] })
      await queryClient.invalidateQueries({
        queryKey: ["adminOrganizationsPaginated"],
      })
    },
  })
}

/** The answer of the invitation creation, with the link of the invitation. */
export type InvitationCreateResult = {
  invitation: ProjectInvitationDto
  acceptUrl: string
  emailSent: boolean
}

/**
 * The identifiers of the queries the administration screens read.
 *
 * The generated keys carry the operation name, so a mutation invalidates
 * every list that shares it.
 */
export const ADMIN_QUERY_IDS = {
  users: "adminUsersControllerListV1",
  categories: "findingsCategoriesControllerListV1",
  projects: "projectsControllerFindAllV1",
  invitations: "invitationsControllerFindAllV1",
} as const

/** Invalidates every list that shares an operation with the mutation. */
function useAdminInvalidation() {
  const queryClient = useQueryClient()

  return (ids: readonly string[]) => {
    for (const id of ids) {
      void queryClient.invalidateQueries({ queryKey: [{ _id: id }] })
      void queryClient.invalidateQueries({ queryKey: [`${id}Paginated`] })
    }
  }
}

/**
 * The members of every organization, or of one organization.
 *
 * The endpoint loads the user and the organization behind the membership.
 * The generated contract describes the answer as unknown because the entity
 * behind it carries no schema, so the rows are read through the shape of
 * `AdminMember`.
 */
export function useAdminUsers(organizationId?: string) {
  return useQuery({
    ...adminUsersControllerListV1Options({
      query: organizationId ? { organizationId } : undefined,
      headers: requestHeaders,
    }),
    select: (data) => (data ?? []) as AdminMember[],
  })
}

/** The finding categories offered by the finding form. */
export function useAdminCategories() {
  return useQuery(
    findingsCategoriesControllerListV1Options({ headers: requestHeaders })
  )
}

/** The projects a finding can be raised against. */
export function useAdminProjects() {
  return useQuery(
    projectsControllerFindAllV1Options({ headers: requestHeaders })
  )
}

/** Every invitation that was sent. */
export function useAdminInvitations() {
  return useQuery(
    invitationsControllerFindAllV1Options({ headers: requestHeaders })
  )
}

/** Creates an account inside a client or a contractor organization. */
export function useCreateAdminUser() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    adminUsersControllerCreateV1Mutation(),
    (body: CreateAdminUserDto) => ({
      body,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.users]
  )
}

/** Changes the name, the organization, or the role of an account. */
export function useUpdateAdminUser() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    adminUsersControllerUpdateV1Mutation(),
    (body: { id: string; dto: UpdateAdminUserDto }) => ({
      path: { id: body.id },
      body: body.dto,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.users]
  )
}

/** Restores the access of an account. */
export function useActivateAdminUser() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    adminUsersControllerActivateV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.users]
  )
}

/** Suspends the access of an account. */
export function useDeactivateAdminUser() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    adminUsersControllerDeactivateV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.users]
  )
}

/**
 * Suspends or restores the access of an account.
 *
 * The two endpoints answer the same way, so one hook decides which of them
 * the request needs.
 */
export function useSetAdminUserActive() {
  const invalidate = useAdminInvalidation()

  return useMutation({
    mutationFn: (variables: { id: string; active: boolean }, context) => {
      const options = variables.active
        ? adminUsersControllerActivateV1Mutation()
        : adminUsersControllerDeactivateV1Mutation()

      return options.mutationFn!(
        { path: { id: variables.id }, headers: requestHeaders },
        context
      )
    },
    onSuccess: () => invalidate([ADMIN_QUERY_IDS.users]),
  })
}

/** Creates a finding category. */
export function useCreateAdminCategory() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    findingsCategoriesControllerCreateV1Mutation(),
    (body: CreateFindingCategoryDto) => ({
      body,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.categories]
  )
}

/** Changes a finding category. */
export function useUpdateAdminCategory() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    findingsCategoriesControllerUpdateV1Mutation(),
    (body: { id: string; dto: UpdateFindingCategoryDto }) => ({
      path: { id: body.id },
      body: body.dto,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.categories]
  )
}

/** Makes a finding category available again. */
export function useActivateAdminCategory() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    findingsCategoriesControllerActivateV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.categories]
  )
}

/** Hides a finding category from the finding form. */
export function useDeactivateAdminCategory() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    findingsCategoriesControllerDeactivateV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.categories]
  )
}

/**
 * Hides a finding category from the finding form, or shows it again.
 *
 * The two endpoints answer the same way, so one hook decides which of them
 * the request needs.
 */
export function useSetAdminCategoryActive() {
  const invalidate = useAdminInvalidation()

  return useMutation({
    mutationFn: (variables: { id: string; active: boolean }, context) => {
      const options = variables.active
        ? findingsCategoriesControllerActivateV1Mutation()
        : findingsCategoriesControllerDeactivateV1Mutation()

      return options.mutationFn!(
        { path: { id: variables.id }, headers: requestHeaders },
        context
      )
    },
    onSuccess: () => invalidate([ADMIN_QUERY_IDS.categories]),
  })
}

/** Creates a project between a client and a contractor organization. */
export function useCreateAdminProject() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    projectsControllerCreateV1Mutation(),
    (body: CreateProjectDto) => ({
      body,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.projects]
  )
}

/** Changes a project. */
export function useUpdateAdminProject() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    projectsControllerUpdateV1Mutation(),
    (body: { id: string; dto: UpdateProjectDto }) => ({
      path: { id: body.id },
      body: body.dto,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.projects]
  )
}

/** Removes a project. */
export function useDeleteAdminProject() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    projectsControllerRemoveV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.projects]
  )
}

/** Invites a user to an organization and to a set of projects. */
export function useCreateAdminInvitation() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    invitationsControllerCreateV1Mutation(),
    (body: CreateProjectInvitationDto) => ({
      body,
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.invitations]
  )
}

/** Sends a new link for an invitation that was not accepted yet. */
export function useResendAdminInvitation() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    invitationsControllerResendV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.invitations]
  )
}

/** Makes an invitation unusable. */
export function useRevokeAdminInvitation() {
  const invalidate = useAdminInvalidation()

  return useScopedMutation(
    invitationsControllerRevokeV1Mutation(),
    (body: { id: string }) => ({
      path: { id: body.id },
      headers: requestHeaders,
    }),
    [ADMIN_QUERY_IDS.invitations]
  )
}

export type {
  CreateAdminUserDto,
  CreateFindingCategoryDto,
  CreateProjectDto,
  CreateProjectInvitationDto,
  FindingCategoryDto,
  ProjectDto,
  ProjectInvitationDto,
  UpdateAdminUserDto,
  UpdateFindingCategoryDto,
  UpdateProjectDto,
}
