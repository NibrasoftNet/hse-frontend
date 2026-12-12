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
import { LogoUploadArea } from "@workspace/ui/components/logo-upload-area"
import { toast } from "@workspace/ui/components/toast"
import { errorMessage } from "@workspace/hse/api-errors"
import {
  profileLogoFileId,
  profileLogoReference,
  useDeleteProfileLogoMutation,
  useProfileLogoUrl,
  useUploadProfileLogoMutation,
} from "@workspace/hse/profile-service"
import {
  useAdminOrganizationMutation,
  useAdminOrganizationsPaginated,
  type AdminOrganization,
} from "@workspace/hse/admin-service"
import { PERMISSIONS } from "@workspace/hse/permissions"

const emptyForm: {
  name: string
  slug: string
  type: "client" | "contractor"
  logo: string | null
} = {
  name: "",
  slug: "",
  type: "client",
  logo: null,
}

export default function AdminOrganizationsPage() {
  const [page, setPage] = useState(1)
  const organizations = useAdminOrganizationsPaginated(page)
  const mutation = useAdminOrganizationMutation()
  const uploadLogo = useUploadProfileLogoMutation()
  const deleteLogo = useDeleteProfileLogoMutation()
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const logoUrl = useProfileLogoUrl(form.logo).data?.url

  const reset = () => {
    setEditId(null)
    setForm(emptyForm)
    setLogoFile(null)
  }

  const startEdit = (organization: AdminOrganization) => {
    setEditId(organization.id)
    setForm({
      name: organization.name,
      slug: organization.slug,
      type: organization.type,
      logo: organization.logo,
    })
    setLogoFile(null)
  }

  const save = async () => {
    const previousLogo = form.logo
    let logo = form.logo
    if (logoFile) {
      try {
        const uploaded = await uploadLogo.mutateAsync(logoFile)
        logo = profileLogoReference(uploaded.id)
      } catch (error) {
        toast.error("Logo upload failed", errorMessage(error))
        return
      }
    }
    const body = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      logo,
      ...(!editId ? { type: form.type } : {}),
    }
    try {
      await mutation.mutateAsync({
        url: editId
          ? `/api/v1/admin/organizations/${editId}`
          : "/api/v1/admin/organizations",
        method: editId ? "PATCH" : "POST",
        body,
      })
      const previousFileId = profileLogoFileId(previousLogo)
      if (previousFileId && previousLogo !== logo) {
        try {
          await deleteLogo.mutateAsync(previousFileId)
        } catch (error) {
          toast.error(
            "Organization saved, but previous logo cleanup failed",
            errorMessage(error)
          )
        }
      }
      toast.success(
        editId ? "Organization updated" : "Organization created",
        `${body.name} was saved.`
      )
      reset()
    } catch (error) {
      toast.error(
        "Organization was not saved",
        errorMessage(error, "Check the name and unique URL slug.")
      )
    }
  }

  const setOrganizationActive = async (organization: AdminOrganization) => {
    const active = !organization.active
    try {
      await mutation.mutateAsync({
        url: `/api/v1/admin/organizations/${organization.id}/${active ? "activate" : "deactivate"}`,
        method: "POST",
      })
      toast.success(
        active ? "Organization activated" : "Organization deactivated",
        `${organization.name} is now ${active ? "active" : "inactive"}.`
      )
    } catch (error) {
      toast.error("Organization status was not changed", errorMessage(error))
    }
  }

  const columns: Array<AdminColumn<AdminOrganization>> = [
    {
      key: "name",
      header: "Organization",
      render: (organization) => organization.name,
    },
    {
      key: "slug",
      header: "Slug",
      render: (organization) => organization.slug,
    },
    {
      key: "type",
      header: "Type",
      render: (organization) =>
        organization.type === "client" ? "Client" : "Contractor",
    },
    {
      key: "active",
      header: "Status",
      render: (organization) => (
        <Badge variant={organization.active ? "default" : "secondary"}>
          {organization.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (organization) => (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => startEdit(organization)}
          >
            Edit
          </Button>
          {organization.active ? (
            <ConfirmActionButton
              size="sm"
              label="Deactivate"
              title={`Deactivate ${organization.name}?`}
              description="Its members will lose access to this organization."
              confirmLabel="Deactivate organization"
              onConfirm={() => void setOrganizationActive(organization)}
            />
          ) : (
            <Button
              size="sm"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() => void setOrganizationActive(organization)}
            >
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <AuthorizedRoute
      title=""
      description=""
      permissions={PERMISSIONS.manageOrganizations}
    >
      <div className="flex flex-col gap-6">
        <AdminPageHeader
          title="Organizations"
          description="Manage organization names, slugs, types, and access status. Organization type is fixed after creation."
          action={<Button onClick={reset}>New organization</Button>}
        />
        {organizations.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load organizations: {errorMessage(organizations.error)}
          </p>
        ) : null}
        <AdminTable
          columns={columns}
          rows={organizations.data?.data ?? []}
          getRowId={(organization) => organization.id}
          loading={organizations.isLoading}
          emptyMessage="No organizations have been created."
        />
        <AdminPagination
          currentPage={organizations.data?.meta.currentPage ?? page}
          totalPages={organizations.data?.meta.totalPages ?? 1}
          onPageChange={setPage}
        />

        <section className="space-y-4 border p-4">
          <h2 className="font-semibold">
            {editId ? "Edit organization" : "Create organization"}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Name
              <Input
                value={form.name}
                maxLength={160}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </label>
            <label className="grid gap-1 text-sm">
              Slug
              <Input
                value={form.slug}
                maxLength={100}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
              />
            </label>
            <label className="grid gap-1 text-sm">
              Type
              <select
                className="h-9 border bg-background px-2 text-sm"
                value={form.type}
                disabled={Boolean(editId)}
                onChange={(event) =>
                  setForm({
                    ...form,
                    type: event.target.value as typeof form.type,
                  })
                }
              >
                <option value="client">Client</option>
                <option value="contractor">Contractor</option>
              </select>
            </label>
            <div className="grid gap-2 text-sm">
              <span>Organization logo</span>
              <LogoUploadArea
                id="organization-logo"
                label="Organization logo"
                imageUrl={logoFile ? null : logoUrl}
                fileName={logoFile?.name}
                description={
                  logoFile
                    ? "This image will be uploaded when you save the organization."
                    : "Choose an image file up to 5 MB."
                }
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null
                  if (file && !file.type.startsWith("image/")) {
                    toast.error("Invalid logo", "Choose an image file.")
                    event.target.value = ""
                    return
                  }
                  if (file && file.size > 5 * 1024 * 1024) {
                    toast.error(
                      "Logo is too large",
                      "Choose an image smaller than 5 MB."
                    )
                    event.target.value = ""
                    return
                  }
                  setLogoFile(file)
                }}
              />
              {form.logo || logoFile ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-fit"
                  onClick={() => {
                    setLogoFile(null)
                    setForm({ ...form, logo: null })
                  }}
                >
                  Remove logo
                </Button>
              ) : null}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              disabled={
                mutation.isPending ||
                uploadLogo.isPending ||
                deleteLogo.isPending ||
                form.name.trim().length < 2 ||
                !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
                  form.slug.trim().toLowerCase()
                )
              }
              onClick={() => void save()}
            >
              {mutation.isPending || uploadLogo.isPending
                ? "Saving…"
                : editId
                  ? "Save organization"
                  : "Create organization"}
            </Button>
            {editId ? <ConfirmCancelEditButton onConfirm={reset} /> : null}
          </div>
        </section>
      </div>
    </AuthorizedRoute>
  )
}
