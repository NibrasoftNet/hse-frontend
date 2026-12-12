"use client"

import { useQuery } from "@tanstack/react-query"
import {
  findingsCategoriesControllerListV1Options,
  masterDataControllerListAreasV1Options,
  masterDataControllerListContractorsV1Options,
  masterDataControllerListValuesV1Options,
  projectsControllerFindAllV1Options,
} from "@workspace/api-client/tanstack"
import type {
  AreaDto,
  ContractorOptionDto,
  FindingCategoryDto,
  ProjectDto,
} from "@workspace/api-client"
import type { MasterValueType } from "./master-data-service"
import { requestHeaders } from "./mutation"
import { useSuperApproverCandidates } from "./users-service"

export type FindingFormOptionsData = {
  projects: ProjectDto[]
  areas: AreaDto[]
  categories: FindingCategoryDto[]
  findingTypes: string[]
  consequences: string[]
  projectPhases: string[]
  contractors: ContractorOptionDto[]
  superApprovers?: Array<{ id: string; name: string }>
}

/**
 * The projects the signed-in user can reach through their memberships.
 *
 * The reference data is shared by every organization and rarely changes, so
 * the query is cached for the lifetime of the session.
 */
export function useProjects() {
  return useQuery({
    ...projectsControllerFindAllV1Options({ headers: requestHeaders }),
    staleTime: 60 * 1000,
  })
}

/** The areas a finding can be raised in. */
export function useAreas() {
  return useQuery({
    ...masterDataControllerListAreasV1Options({ headers: requestHeaders }),
    staleTime: 5 * 60 * 1000,
  })
}

/** The finding categories offered by the finding form. */
export function useCategories() {
  return useQuery({
    ...findingsCategoriesControllerListV1Options({ headers: requestHeaders }),
    staleTime: 5 * 60 * 1000,
  })
}

/** The contractor organizations an external finding can be assigned to. */
export function useContractors() {
  return useQuery({
    ...masterDataControllerListContractorsV1Options({
      headers: requestHeaders,
    }),
    staleTime: 5 * 60 * 1000,
  })
}

/** The reference values of one list. */
export function useMasterValues(type?: MasterValueType) {
  return useQuery({
    ...masterDataControllerListValuesV1Options({
      query: { type },
      headers: requestHeaders,
    }),
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Loads every option the finding form needs in one place.
 *
 * The reference data is shared by every organization and rarely changes, so
 * the queries are cached for the lifetime of the session.
 */
export function useFindingFormOptions(includeSuperApprovers = false) {
  const areas = useAreas()
  const categories = useCategories()
  const projects = useProjects()
  const contractors = useContractors()
  const findingTypes = useMasterValues("finding_type")
  const consequences = useMasterValues("consequence")
  const projectPhases = useMasterValues("project_phase")
  const superApprovers = useSuperApproverCandidates(includeSuperApprovers)

  const values = (data: { value: string }[] | undefined) =>
    (data ?? []).map((entry) => entry.value)

  const options: FindingFormOptionsData = {
    projects: projects.data ?? [],
    areas: areas.data ?? [],
    categories: categories.data ?? [],
    findingTypes: values(findingTypes.data),
    consequences: values(consequences.data),
    projectPhases: values(projectPhases.data),
    contractors: contractors.data ?? [],
    superApprovers: (superApprovers.data ?? []).map((member) => ({
      id: member.id,
      name: member.name,
    })),
  }

  return {
    options,
    isLoading:
      areas.isLoading ||
      categories.isLoading ||
      projects.isLoading ||
      contractors.isLoading ||
      findingTypes.isLoading ||
      consequences.isLoading ||
      projectPhases.isLoading ||
      (includeSuperApprovers && superApprovers.isLoading),
    error:
      areas.error ??
      categories.error ??
      projects.error ??
      contractors.error ??
      findingTypes.error ??
      consequences.error ??
      projectPhases.error ??
      (includeSuperApprovers ? superApprovers.error : null),
  }
}
