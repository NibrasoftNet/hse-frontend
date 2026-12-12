"use client"

import { useMemo, useState } from "react"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import {
  AdminPageHeader,
  AdminPagination,
  AdminTable,
  ConfirmActionButton,
  ConfirmCancelEditButton,
  type AdminColumn,
} from "@workspace/ui/components/admin/admin-ui"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Badge } from "@workspace/ui/components/badge"
import { toast } from "@workspace/ui/components/toast"
import {
  useAdminAreas,
  useAdminMasterDataMutation,
  type AdminArea,
} from "@workspace/hse/admin-master-data-service"
import { errorMessage } from "@workspace/hse/api-errors"
import { useAdminPaginatedList } from "@workspace/hse/admin-master-data-service"
import { PERMISSIONS } from "@workspace/hse/permissions"
import { useAdminProjects } from "@workspace/hse/admin-service"

const DEFAULT_AREA_PROJECT_ID = "076748b4-37f8-4296-8bc4-4024baf4f235"

const blank = {
  name: "",
  projectId: DEFAULT_AREA_PROJECT_ID,
  parentId: "",
  sortOrder: 0,
  latitude: "",
  longitude: "",
}
export default function AdminAreasPage() {
  const [page, setPage] = useState(1)
  const query = useAdminAreas()
  const projectsQuery = useAdminProjects()
  const tableQuery = useAdminPaginatedList<AdminArea>(
    "adminAreasPaginated", "/api/v1/admin/areas/paginated", page,
  )
  const mutation = useAdminMasterDataMutation()
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState(blank)
  const activeProjects = useMemo(
    () => (projectsQuery.data ?? []).filter((project) => project.active),
    [projectsQuery.data],
  )
  const selectedProjectId = activeProjects.some(
    (project) => project.id === form.projectId,
  )
    ? form.projectId
    : activeProjects.find((project) => project.id === DEFAULT_AREA_PROJECT_ID)
        ?.id ?? activeProjects[0]?.id ?? ""
  const areas = query.data ?? []
  const parents = useMemo(
    () =>
      areas.filter(
        (area) =>
          area.active &&
          area.projectId === selectedProjectId &&
          area.id !== editId &&
          (area.parentId
            ? areas.find((parent) => parent.id === area.parentId)?.parentId ==
              null
            : true)
      ),
    [areas, editId, selectedProjectId]
  )
  const path = (area: AdminArea) => {
    const parts = [area.name]
    let parentId = area.parentId
    while (parentId) {
      const parent = areas.find((item) => item.id === parentId)
      if (!parent) break
      parts.unshift(parent.name)
      parentId = parent.parentId
    }
    return parts.join(" / ")
  }
  const startEdit = (area: AdminArea) => {
    setEditId(area.id)
    setForm({
      name: area.name,
      projectId: area.projectId,
      parentId: area.parentId ?? "",
      sortOrder: area.sortOrder,
      latitude: area.latitude == null ? "" : String(area.latitude),
      longitude: area.longitude == null ? "" : String(area.longitude),
    })
  }
  const reset = () => {
    setEditId(null)
    setForm(blank)
  }
  const save = async () => {
    const body = {
      name: form.name.trim(),
      ...(!editId ? { projectId: selectedProjectId } : {}),
      parentId: form.parentId || null,
      sortOrder: Number(form.sortOrder),
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
    }
    try {
      await mutation.mutateAsync({
        url: editId ? `/api/v1/admin/areas/${editId}` : "/api/v1/admin/areas",
        method: editId ? "PATCH" : "POST",
        body,
      })
      toast.success(
        editId ? "Area updated" : "Area created",
        `${body.name} was saved.`
      )
      reset()
    } catch (error) {
      toast.error(
        "The Area was not saved",
        errorMessage(error, "Check its name, parent, and coordinates.")
      )
    }
  }
  const columns: Array<AdminColumn<AdminArea>> = [
    { key: "name", header: "Area path", render: (area) => path(area) },
    {
      key: "level",
      header: "Level",
      render: (area) =>
        area.parentId
          ? areas.find((a) => a.id === area.parentId)?.parentId
            ? "Sub-sub-area"
            : "Sub-area"
          : "Area",
    },
    {
      key: "coordinates",
      header: "Coordinates",
      render: (area) =>
        area.latitude == null || area.longitude == null
          ? "—"
          : `${area.latitude}, ${area.longitude}`,
    },
    { key: "sortOrder", header: "Order", render: (area) => area.sortOrder },
    {
      key: "active",
      header: "Status",
      render: (area) => (
        <Badge variant={area.active ? "default" : "secondary"}>
          {area.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (area) => (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => startEdit(area)}>
            Edit
          </Button>
          {area.active ? (
            <ConfirmActionButton
              size="sm"
              label="Deactivate"
              title={`Deactivate ${area.name}?`}
              description="This Area will no longer be available for new findings."
              confirmLabel="Deactivate Area"
              onConfirm={() =>
              mutation.mutate(
                {
                  url: `/api/v1/admin/areas/${area.id}/${area.active ? "deactivate" : "activate"}`,
                  method: "POST",
                },
                {
                  onSuccess: () =>
                    toast.success(
                      "Area updated",
                      `${area.name} status changed.`
                    ),
                  onError: (error) =>
                    toast.error(
                      "Area status was not changed",
                      errorMessage(error)
                    ),
                }
              )
              }
            />
          ) : (
            <Button
              size="sm"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate(
                  {
                    url: `/api/v1/admin/areas/${area.id}/activate`,
                    method: "POST",
                  },
                  {
                    onSuccess: () =>
                      toast.success("Area updated", `${area.name} status changed.`),
                    onError: (error) =>
                      toast.error("Area status was not changed", errorMessage(error)),
                  },
                )
              }
            >
              Activate
            </Button>
          )}
          <ConfirmActionButton
            size="sm"
            variant="ghost"
            disabled={mutation.isPending}
            label="Delete"
            title={`Permanently delete Area “${area.name}”?`}
            description="This action cannot be undone. Areas referenced by findings must be deactivated instead."
            confirmLabel="Delete Area"
            cancelLabel="Cancel"
            onConfirm={() =>
              mutation.mutate(
                { url: `/api/v1/admin/areas/${area.id}`, method: "DELETE" },
                {
                  onSuccess: () =>
                    toast.success("Area deleted", `${area.name} was removed.`),
                  onError: (error) =>
                    toast.error(
                      "Area was not deleted",
                      errorMessage(
                        error,
                        "Referenced Areas must be deactivated."
                      )
                    ),
                }
              )
            }
          />
        </div>
      ),
    },
  ]
  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.adminWorkspace}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Area hierarchy"
          description="Manage the nine project Areas and any client-supplied sub-area values. The hierarchy supports three levels; coordinates are optional."
          action={
            <Button
              onClick={() => {
                reset()
                document
                  .getElementById("area-editor")
                  ?.scrollIntoView({ behavior: "smooth" })
              }}
            >
              New Area
            </Button>
          }
        />
        {query.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load Areas: {errorMessage(query.error)}
          </p>
        ) : null}
        <AdminTable
          columns={columns}
          rows={tableQuery.data?.data ?? []}
          getRowId={(area) => area.id}
          loading={tableQuery.isLoading}
          emptyMessage="No Area values are configured."
        />
        <AdminPagination
          currentPage={tableQuery.data?.meta.currentPage ?? page}
          totalPages={tableQuery.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
        <section id="area-editor" className="space-y-4 border p-4">
          <h2 className="font-semibold">
            {editId ? "Edit Area" : "Create Area"}
          </h2>
          {projectsQuery.isError ? (
            <p role="alert" className="text-sm text-destructive">
              Could not load projects: {errorMessage(projectsQuery.error)}
            </p>
          ) : null}
          {!projectsQuery.isLoading &&
          !projectsQuery.isError &&
          activeProjects.length === 0 ? (
            <p role="alert" className="text-sm text-destructive">
              Create or activate a project before creating an Area.
            </p>
          ) : null}
          <div className="grid gap-3 md:grid-cols-2">
            {!editId ? (
              <label className="grid gap-1 text-sm">
                Project
                <select
                  className="h-9 border bg-background px-2 text-sm"
                  value={selectedProjectId}
                  disabled={projectsQuery.isLoading || activeProjects.length === 0}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      projectId: event.target.value,
                      parentId: "",
                    })
                  }
                  required
                >
                  <option value="">Select a project</option>
                  {activeProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="grid gap-1 text-sm">
                Project
                <p className="flex h-9 items-center border bg-muted px-2">
                  {projectsQuery.data?.find((project) => project.id === form.projectId)
                    ?.name ?? form.projectId}
                </p>
              </div>
            )}
            <label className="grid gap-1 text-sm">
              Name
              <Input
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                maxLength={120}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Parent Area
              <select
                className="h-9 border bg-background px-2 text-sm"
                value={form.parentId}
                onChange={(event) =>
                  setForm({ ...form, parentId: event.target.value })
                }
              >
                <option value="">Top-level Area</option>
                {parents.map((area) => (
                  <option key={area.id} value={area.id}>
                    {path(area)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Sort order
              <Input
                type="number"
                value={form.sortOrder}
                onChange={(event) =>
                  setForm({ ...form, sortOrder: Number(event.target.value) })
                }
              />
            </label>
            <label className="grid gap-1 text-sm">
              Latitude (optional)
              <Input
                type="number"
                step="0.000001"
                min={-90}
                max={90}
                value={form.latitude}
                onChange={(event) =>
                  setForm({ ...form, latitude: event.target.value })
                }
              />
            </label>
            <label className="grid gap-1 text-sm">
              Longitude (optional)
              <Input
                type="number"
                step="0.000001"
                min={-180}
                max={180}
                value={form.longitude}
                onChange={(event) =>
                  setForm({ ...form, longitude: event.target.value })
                }
              />
            </label>
          </div>
          <div className="flex gap-2">
            <Button
              disabled={
                mutation.isPending ||
                !form.name.trim() ||
                (!editId && !selectedProjectId)
              }
              onClick={() => void save()}
            >
              {mutation.isPending
                ? "Saving…"
                : editId
                  ? "Save Area"
                  : "Create Area"}
            </Button>
            {editId ? (
              <ConfirmCancelEditButton onConfirm={reset} />
            ) : null}
          </div>
        </section>
      </div>
    </AuthorizedRoute>
  )
}
