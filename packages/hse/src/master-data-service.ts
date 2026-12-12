'use client';

import type {
  AreaDto,
  ContractorOptionDto,
  FindingCategoryDto,
  FindingMasterValueDto,
  ProjectDto,
} from '@workspace/api-client';

/** The areas a finding can be raised in. */
export type AreaOption = AreaDto;

/** A reference value of the finding form. */
export type MasterValueOption = FindingMasterValueDto;

/** The reference lists the finding form reads. */
export type MasterValueType =
  | 'finding_type'
  | 'consequence'
  | 'project_phase';

export type CategoryTree = {
  mainCategories: FindingCategoryDto[];
  subcategoriesByParent: Record<string, FindingCategoryDto[]>;
};

/**
 * Splits the flat category list into main categories and their children. The
 * backend stores the relationship through `parentId`, so the tree is built
 * on the client.
 */
export function buildCategoryTree(
  categories: FindingCategoryDto[],
): CategoryTree {
  const mainCategories = categories.filter((category) => !category.parentId);
  const subcategoriesByParent: Record<string, FindingCategoryDto[]> = {};

  for (const category of categories) {
    if (!category.parentId) continue;
    const siblings = subcategoriesByParent[category.parentId] ?? [];
    siblings.push(category);
    subcategoriesByParent[category.parentId] = siblings;
  }

  return { mainCategories, subcategoriesByParent };
}

/** Flattens the area list so the parent area can act as an option group. */
export function buildAreaOptions(areas: AreaOption[]) {
  const roots = areas.filter((area) => !area.parentId);
  const childrenByParent: Record<string, AreaOption[]> = {};

  for (const area of areas) {
    if (!area.parentId) continue;
    const siblings = childrenByParent[area.parentId] ?? [];
    siblings.push(area);
    childrenByParent[area.parentId] = siblings;
  }

  return { roots, childrenByParent };
}

export type { ContractorOptionDto, FindingCategoryDto, ProjectDto };
