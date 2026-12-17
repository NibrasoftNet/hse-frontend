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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { toast } from "@workspace/ui/components/toast"
import {
  useAdminMasterValues,
  useAdminMasterDataMutation,
  type AdminMasterValue,
  type AdminMasterValueType,
} from "@workspace/hse/admin-master-data-service"
import { errorMessage } from "@workspace/hse/api-errors"
import { PERMISSIONS } from "@workspace/hse/permissions"

const MASTER_VALUE_TYPES: Record<
  AdminMasterValueType,
  { label: string; singular: string; description: string }
> = {
  project_phase: {
    label: "Project Phases",
    singular: "Project Phase",
    description:
      "Maintain active phase values used when creating and editing findings.",
  },
  finding_type: {
    label: "Finding Types",
    singular: "Finding Type",
    description: "Maintain finding types shown when recording a finding.",
  },
  consequence: {
    label: "Consequences",
    singular: "Consequence",
    description:
      "Maintain potential consequences shown when recording a finding.",
  },
}

export default function AdminMasterValuesPage() {
  const [page, setPage] = useState(1)
  const [type, setType] = useState<AdminMasterValueType>("project_phase")
  const query = useAdminMasterValues(type, page)
  const mutation = useAdminMasterDataMutation()
  const [editId, setEditId] = useState<string | null>(null)
  const [value, setValue] = useState("")
  const [sortOrder, setSortOrder] = useState(0)
  const values = query.data?.data ?? []
  const valueType = MASTER_VALUE_TYPES[type]
  const valueEndpoint = `/api/v1/admin/master-values/${type}`
  const reset = () => {
    setEditId(null)
    setValue("")
    setSortOrder(0)
  }
  const columns: Array<AdminColumn<AdminMasterValue>> = [
    {
      key: "value",
      header: valueType.singular,
      render: (phase) => phase.value,
    },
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
              setSortOrder(phase.sortOrder ?? 0)
            }}
          >
            Edit
          </Button>
          {phase.active ? (
            <ConfirmActionButton
              size="sm"
              label="Deactivate"
              title={`Deactivate ${phase.value}?`}
              description={`This ${valueType.singular} will no longer be available for new findings.`}
              confirmLabel={`Deactivate ${valueType.singular.toLowerCase()}`}
              onConfirm={() =>
                mutation.mutate(
                  {
                    url: `${valueEndpoint}/${phase.id}/deactivate`,
                    method: "POST",
                  },
                  {
                    onSuccess: () =>
                      toast.success(
                        `${valueType.singular} updated`,
                        `${phase.value} status changed.`
                      ),
                    onError: (error) =>
                      toast.error(
                        `${valueType.singular} was not updated`,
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
                    url: `${valueEndpoint}/${phase.id}/activate`,
                    method: "POST",
                  },
                  {
                    onSuccess: () =>
                      toast.success(
                        `${valueType.singular} updated`,
                        `${phase.value} status changed.`
                      ),
                    onError: (error) =>
                      toast.error(
                        `${valueType.singular} was not updated`,
                        errorMessage(error)
                      ),
                  }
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
            title={`Permanently delete ${valueType.singular} “${phase.value}”?`}
            description={`This action cannot be undone. ${valueType.label} referenced by findings must be deactivated instead.`}
            confirmLabel={`Delete ${valueType.singular}`}
            cancelLabel="Cancel"
            onConfirm={() =>
              mutation.mutate(
                {
                  url: `${valueEndpoint}/${phase.id}`,
                  method: "DELETE",
                },
                {
                  onSuccess: () =>
                    toast.success(
                      `${valueType.singular} deleted`,
                      `${phase.value} was removed.`
                    ),
                  onError: (error) =>
                    toast.error(
                      `${valueType.singular} was not deleted`,
                      errorMessage(
                        error,
                        `${valueType.label} referenced by findings must be deactivated.`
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
        url: editId ? `${valueEndpoint}/${editId}` : valueEndpoint,
        method: editId ? "PATCH" : "POST",
        body: { value: value.trim(), sortOrder },
      })
      toast.success(
        editId
          ? `${valueType.singular} updated`
          : `${valueType.singular} created`,
        `${value.trim()} was saved.`
      )
      reset()
    } catch (error) {
      toast.error(`${valueType.singular} was not saved`, errorMessage(error))
    }
  }
  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.adminWorkspace}
    >
      <Tabs
        value={type}
        onValueChange={(selectedValue) => {
          if (
            typeof selectedValue !== "string" ||
            !Object.keys(MASTER_VALUE_TYPES).includes(selectedValue)
          ) {
            return
          }
          setType(selectedValue as AdminMasterValueType)
          setPage(1)
          reset()
        }}
      >
        <TabsList aria-label="Finding master data types">
          {Object.entries(MASTER_VALUE_TYPES).map(([typeValue, option]) => (
            <TabsTrigger key={typeValue} value={typeValue}>
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={type}>
          <div className="flex flex-col gap-6">
            <AdminPageHeader
              title={valueType.label}
              description={valueType.description}
              action={<Button onClick={reset}>New {valueType.singular}</Button>}
            />
            {query.isError ? (
              <p role="alert" className="text-sm text-destructive">
                Could not load {valueType.label}: {errorMessage(query.error)}
              </p>
            ) : null}
            <AdminTable
              columns={columns}
              rows={values}
              getRowId={(masterValue) => masterValue.id}
              loading={query.isLoading}
              emptyMessage={`No ${valueType.label} are configured.`}
            />
            <AdminPagination
              currentPage={query.data?.meta.currentPage ?? page}
              totalPages={query.data?.meta.totalPages ?? 1}
              onPageChange={setPage}
            />
            <section className="flex flex-col gap-4 border p-4">
              <h2 className="font-semibold">
                {editId
                  ? `Edit ${valueType.singular}`
                  : `Create ${valueType.singular}`}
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
                    onChange={(event) =>
                      setSortOrder(Number(event.target.value))
                    }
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
                      ? `Save ${valueType.singular}`
                      : `Create ${valueType.singular}`}
                </Button>
                {editId ? <ConfirmCancelEditButton onConfirm={reset} /> : null}
              </div>
            </section>
          </div>
        </TabsContent>
      </Tabs>
    </AuthorizedRoute>
  )
}
