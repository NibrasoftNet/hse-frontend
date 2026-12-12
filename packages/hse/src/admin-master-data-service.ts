"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "@workspace/api-client/client"
import { requestHeaders } from "./mutation"
import "./api"

export type AdminArea = {
  id: string
  name: string
  projectId: string
  parentId: string | null
  active: boolean
  sortOrder: number
  latitude: number | null
  longitude: number | null
}
export type AdminProjectPhase = {
  id: string
  value: string
  active: boolean
  sortOrder: number
}
export type AdminPaginatedResult<T> = {
  data: T[]
  meta: {
    currentPage: number
    totalPages: number
    totalItems: number
    itemsPerPage: number
  }
}
type AdminMasterDataWrite = Record<string, unknown>

async function requestAdmin<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  url: string,
  body?: AdminMasterDataWrite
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

export function useAdminAreas() {
  return useQuery({
    queryKey: ["adminAreas"],
    queryFn: () => requestAdmin<AdminArea[]>("GET", "/api/v1/admin/areas"),
  })
}
export function useAdminProjectPhases() {
  return useQuery({
    queryKey: ["adminProjectPhases"],
    queryFn: () =>
      requestAdmin<AdminProjectPhase[]>("GET", "/api/v1/admin/project-phases"),
  })
}

export function useAdminPaginatedList<T>(
  queryKey: string,
  url: string,
  page: number,
  queryParams: Record<string, string | number | undefined> = {},
) {
  const params = new URLSearchParams({ page: String(page), limit: "20" })
  for (const [key, value] of Object.entries(queryParams)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return useQuery({
    queryKey: [queryKey, page, queryParams],
    queryFn: () =>
      requestAdmin<AdminPaginatedResult<T>>("GET", `${url}?${params.toString()}`),
  })
}

function useAdminMasterMutation<T>() {
  const queryClient = useQueryClient()
  return useMutation<
    T,
    Error,
    {
      url: string
      method: "POST" | "PATCH" | "DELETE"
      body?: AdminMasterDataWrite
    }
  >({
    mutationFn: ({ url, method, body }) => requestAdmin<T>(method, url, body),
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({
        queryKey: [variables.url.includes("project-phases") ? "adminProjectPhases" : "adminAreas"],
      })
      await queryClient.invalidateQueries({
        queryKey: [variables.url.includes("project-phases") ? "adminProjectPhasesPaginated" : "adminAreasPaginated"],
      })
      await queryClient.invalidateQueries({
        queryKey: [{ _id: "masterDataControllerListAreasV1" }],
      })
      await queryClient.invalidateQueries({
        queryKey: [{ _id: "masterDataControllerListValuesV1" }],
      })
    },
  })
}

export function useAdminMasterDataMutation() {
  return useAdminMasterMutation<
    AdminArea | AdminProjectPhase | { id: string; deleted: boolean }
  >()
}
