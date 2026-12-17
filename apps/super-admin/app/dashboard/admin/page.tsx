"use client"

import { DashboardCard } from "@workspace/ui/components/dashboard-card"
import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import {
  useAdminCategories,
  useAdminInvitations,
  useAdminOrganizations,
  useAdminProjects,
  useAdminUsers,
} from "@workspace/hse/admin-service"
import {
  useAdminAreas,
  useAdminMasterValues,
} from "@workspace/hse/admin-master-data-service"
import { PERMISSIONS } from "@workspace/hse/permissions"

const ADMIN_LINKS = [
  {
    href: "/dashboard/admin/areas",
    title: "Areas",
    description: "Manage the project Area hierarchy and optional coordinates.",
  },
  {
    href: "/dashboard/admin/master-values",
    title: "Finding master values",
    description:
      "Manage project phases, finding types, and potential consequences.",
  },
  {
    href: "/dashboard/admin/projects",
    title: "Projects",
    description: "Create, edit, and retire client and contractor projects.",
  },
  {
    href: "/dashboard/admin/organizations",
    title: "Organizations",
    description:
      "Create, edit, activate, and deactivate client or contractor organizations.",
  },
  {
    href: "/dashboard/admin/users",
    title: "Users",
    description:
      "Create client and contractor accounts, assign roles, and activate or deactivate access.",
  },
  {
    href: "/dashboard/admin/categories",
    title: "Finding categories",
    description:
      "Maintain the hazard and environmental categories used by the form.",
  },
  {
    href: "/dashboard/admin/invitations",
    title: "Invitations",
    description: "Invite users, resend links, and revoke pending invitations.",
  },
]

export default function AdminDashboardPage() {
  const projects = useAdminProjects()
  const organizations = useAdminOrganizations()
  const areas = useAdminAreas()
  const masterValues = useAdminMasterValues("project_phase", 1)
  const users = useAdminUsers()
  const categories = useAdminCategories()
  const invitations = useAdminInvitations()

  const counts: Record<string, number | undefined> = {
    "/dashboard/admin/projects": projects.data?.length,
    "/dashboard/admin/organizations": organizations.data?.length,
    "/dashboard/admin/areas": areas.data?.length,
    "/dashboard/admin/master-values": masterValues.data?.meta.totalItems,
    "/dashboard/admin/users": users.data?.length,
    "/dashboard/admin/categories": categories.data?.length,
    "/dashboard/admin/invitations": invitations.data?.length,
  }

  return (
    <AuthorizedRoute
      title="Super Admin"
      description="Manage users, reference data and invitations."
      permissions={PERMISSIONS.adminWorkspace}
    >
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {ADMIN_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="block transition-transform hover:scale-[1.01]"
          >
            <DashboardCard
              title={link.title}
              value={counts[link.href] ?? "—"}
              description={link.description}
            />
          </a>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        The Super Admin role does not manage findings, approval queues, or
        operational workflow actions. Those screens are available to the
        Initiator, Approver, and Contractor personas.
      </p>
    </AuthorizedRoute>
  )
}
