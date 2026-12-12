"use client"

import { useState } from "react"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import {
  AdminPageHeader,
  AdminPagination,
  AdminTable,
  ConfirmActionButton,
  ConfirmCancelEditButton,
  type AdminColumn,
} from "@workspace/ui/components/admin/admin-ui"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { toast } from "@workspace/ui/components/toast"
import {
  useAdminMasterDataMutation,
  type AdminProjectPhase,
} from "@workspace/hse/admin-master-data-service"
import { useAdminPaginatedList } from "@workspace/hse/admin-master-data-service"
import { errorMessage } from "@workspace/hse/api-errors"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function AdminProjectPhasesPage() {
  const [page, setPage] = useState(1)
  const query = useAdminPaginatedList<AdminProjectPhase>(
    "adminProjectPhasesPaginated", "/api/v1/admin/project-phases/paginated", page,
  )
  const mutation = useAdminMasterDataMutation()
  const [editId, setEditId] = useState<string | null>(null)
  const [value, setValue] = useState("")
  const [sortOrder, setSortOrder] = useState(0)
  const phases = query.data?.data ?? []
  const reset = () => {
    setEditId(null)
    setValue("")
    setSortOrder(0)
  }
  const columns: Array<AdminColumn<AdminProjectPhase>> = [
    { key: "value", header: "Project Phase", render: (phase) => phase.value },
    { key: "sortOrder", header: "Order", render: (phase) => phase.sortOrder },
    {
      key: "active",
      header: "Status",
      render: (phase) => (
        <Badge variant={phase.active ? "default" : "secondary"}>
          {phase.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (phase) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditId(phase.id)
              setValue(phase.value)
              setSortOrder(phase.sortOrder)
            }}
          >
            Edit
          </Button>
          {phase.active ? (
            <ConfirmActionButton
              size="sm"
              label="Deactivate"
              title={`Deactivate ${phase.value}?`}
              description="This Project Phase will no longer be available for new findings."
              confirmLabel="Deactivate phase"
              onConfirm={() =>
              mutation.mutate(
                {
                  url: `/api/v1/admin/project-phases/${phase.id}/deactivate`,
                  method: "POST",
                },
                {
                  onSuccess: () =>
                    toast.success(
                      "Project Phase updated",
                      `${phase.value} status changed.`
                    ),
                  onError: (error) =>
                    toast.error(
                      "Project Phase was not updated",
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
                    url: `/api/v1/admin/project-phases/${phase.id}/activate`,
                    method: "POST",
                  },
                  {
                    onSuccess: () =>
                      toast.success("Project Phase updated", `${phase.value} status changed.`),
                    onError: (error) =>
                      toast.error("Project Phase was not updated", errorMessage(error)),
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
            title={`Permanently delete Project Phase “${phase.value}”?`}
            description="This action cannot be undone. Phases referenced by findings must be deactivated instead."
            confirmLabel="Delete Project Phase"
            cancelLabel="Cancel"
            onConfirm={() =>
              mutation.mutate(
                {
                  url: `/api/v1/admin/project-phases/${phase.id}`,
                  method: "DELETE",
                },
                {
                  onSuccess: () =>
                    toast.success(
                      "Project Phase deleted",
                      `${phase.value} was removed.`
                    ),
                  onError: (error) =>
                    toast.error(
                      "Project Phase was not deleted",
                      errorMessage(
                        error,
                        "Phases referenced by findings must be deactivated."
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
  const save = async () => {
    try {
      await mutation.mutateAsync({
        url: editId
          ? `/api/v1/admin/project-phases/${editId}`
          : "/api/v1/admin/project-phases",
        method: editId ? "PATCH" : "POST",
        body: { value: value.trim(), sortOrder },
      })
      toast.success(
        editId ? "Project Phase updated" : "Project Phase created",
        `${value.trim()} was saved.`
      )
      reset()
    } catch (error) {
      toast.error("Project Phase was not saved", errorMessage(error))
    }
  }
  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.adminWorkspace}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Project Phases"
          description="Maintain active phase values used by Issuers when creating and editing findings."
          action={<Button onClick={reset}>New Project Phase</Button>}
        />
        {query.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load Project Phases: {errorMessage(query.error)}
          </p>
        ) : null}
        <AdminTable
          columns={columns}
          rows={phases}
          getRowId={(phase) => phase.id}
          loading={query.isLoading}
          emptyMessage="No Project Phases are configured."
        />
        <AdminPagination
          currentPage={query.data?.meta.currentPage ?? page}
          totalPages={query.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />
        <section className="space-y-4 border p-4">
          <h2 className="font-semibold">
            {editId ? "Edit Project Phase" : "Create Project Phase"}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Name
              <Input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                maxLength={120}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Sort order
              <Input
                type="number"
                value={sortOrder}
                onChange={(event) => setSortOrder(Number(event.target.value))}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <Button
              disabled={mutation.isPending || !value.trim()}
              onClick={() => void save()}
            >
              {mutation.isPending
                ? "Saving…"
                : editId
                  ? "Save Project Phase"
                  : "Create Project Phase"}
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
