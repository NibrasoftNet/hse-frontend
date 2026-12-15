"use client"

import { useEffect, useMemo, useState, type ComponentProps, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { useAuth } from "@workspace/hse/auth-context"
import { roleHasPermission, workspaceForRole } from "@workspace/hse/auth-client"
import { PERMISSIONS, type AppPermissions } from "@workspace/hse/permissions"
import { useProjects } from "@workspace/hse/use-master-data"
import {
  AppSidebar,
  type AppSidebarNavItem,
  type AppSidebarProject,
  type AppSidebarSwitcherProject,
} from "@workspace/ui/components/app-sidebar"
import {
  BellIcon,
  BuildingsIcon,
  ChartLineUpIcon,
  ClipboardTextIcon,
  EnvelopeSimpleIcon,
  FolderIcon,
  PlusCircleIcon,
  QueueIcon,
  SquaresFourIcon,
  TagIcon,
  UsersIcon,
} from "@phosphor-icons/react"

export type DashboardPersona = "admin" | "client" | "contractor"

const personaLabel: Record<DashboardPersona, string> = {
  admin: "Super Admin",
  client: "Client",
  contractor: "Contractor",
}

/**
 * The routes of the navigation of a persona.
 *
 * Every application declares the paths of its own screens: the Super Admin
 * application hosts the three personas under `/dashboard`, while the
 * tenant-aware applications keep every route under their dynamic first
 * segment. A route that an application does not offer stays out of the
 * navigation.
 */
export type DashboardNavRoutes = {
  dashboard?: string
  organizations?: string
  projects?: string
  areas?: string
  projectPhases?: string
  users?: string
  categories?: string
  invitations?: string
  findingsRegister?: string
  newFinding?: string
  assignedFindings?: string
  queues?: string
  notifications?: string
  reports?: string
  /** The profile of the signed-in member. */
  profile?: string
}

/** The navigation of every persona an application hosts. */
export type DashboardNav = Partial<
  Record<DashboardPersona, DashboardNavRoutes>
>

type NavEntry = {
  title: string
  url?: string
  icon: ReactNode
}

/**
 * Keeps the entries of a route that the application offers.
 *
 * A persona that an application does not host simply has no route for one of
 * its entries, and that entry stays out of the navigation.
 */
function navEntries(entries: NavEntry[]): AppSidebarNavItem[] {
  return entries
    .filter((entry): entry is NavEntry & { url: string } => Boolean(entry.url))
    .map(({ title, url, icon }) => ({ title, url, icon }))
}

function buildNav(
  persona: DashboardPersona,
  routes: DashboardNav,
  can: (permissions: AppPermissions) => boolean,
): {
  navMain: AppSidebarNavItem[]
  projects: AppSidebarProject[]
} {
  const paths = routes[persona] ?? {}

  if (persona === "admin") {
    // Each administrative area is shown only when the member role grants its
    // permission, so the navigation and the route guard never disagree.
    const adminItems: Array<NavEntry & { permissions: AppPermissions }> = [
      {
        title: "Overview",
        url: paths.dashboard,
        icon: <SquaresFourIcon />,
        permissions: PERMISSIONS.adminWorkspace,
      },
      {
        title: "Projects",
        url: paths.projects,
        icon: <FolderIcon />,
        permissions: PERMISSIONS.manageProjects,
      },
      {
        title: "Organizations",
        url: paths.organizations,
        icon: <BuildingsIcon />,
        permissions: PERMISSIONS.manageOrganizations,
      },
      {
        title: "Areas",
        url: paths.areas,
        icon: <BuildingsIcon />,
        permissions: PERMISSIONS.adminWorkspace,
      },
      {
        title: "Project Phases",
        url: paths.projectPhases,
        icon: <TagIcon />,
        permissions: PERMISSIONS.adminWorkspace,
      },
      {
        title: "Users",
        url: paths.users,
        icon: <UsersIcon />,
        permissions: PERMISSIONS.manageUsers,
      },
      {
        title: "Finding categories",
        url: paths.categories,
        icon: <TagIcon />,
        permissions: PERMISSIONS.manageCategories,
      },
      {
        title: "Invitations",
        url: paths.invitations,
        icon: <EnvelopeSimpleIcon />,
        permissions: PERMISSIONS.manageInvitations,
      },
      {
        title: "Reports",
        url: paths.reports,
        icon: <FolderIcon />,
        permissions: PERMISSIONS.adminWorkspace,
      },
    ]

    return {
      navMain: navEntries(
        adminItems
          .filter((item) => can(item.permissions))
          .map(({ permissions: _permissions, ...item }) => item),
      ),
      projects: [],
    }
  }

  if (persona === "contractor") {
    return {
      navMain: navEntries([
        {
          title: "Dashboard",
          url: paths.dashboard,
          icon: <ChartLineUpIcon />,
        },
        {
          title: "Assigned findings",
          url: paths.assignedFindings,
          icon: <ClipboardTextIcon />,
        },
        {
          title: "Work queues",
          url: paths.queues,
          icon: <QueueIcon />,
        },
        {
          title: "Notifications",
          url: paths.notifications,
          icon: <BellIcon />,
        },
        {
          title: "Reports",
          url: paths.reports,
          icon: <FolderIcon />,
        },
      ]),
      projects: [],
    }
  }

  // The Approver persona reviews findings but never creates them, so the
  // "Raise new finding" entry requires the finding creation permission.
  const canCreateFinding = can(PERMISSIONS.createFinding)

  return {
    navMain: navEntries([
      {
        title: "Dashboard",
        url: paths.dashboard,
        icon: <SquaresFourIcon />,
      },
      {
        title: "Findings register",
        url: paths.findingsRegister,
        icon: <ClipboardTextIcon />,
      },
      ...(canCreateFinding
        ? [
            {
              title: "Raise new finding",
              url: paths.newFinding,
              icon: <PlusCircleIcon />,
            },
          ]
        : []),
      {
        title: "Work queues",
        url: paths.queues,
        icon: <QueueIcon />,
      },
      {
        title: "Notifications",
        url: paths.notifications,
        icon: <BellIcon />,
      },
      {
        title: "Reports",
        url: paths.reports,
        icon: <FolderIcon />,
      },
    ]),
    projects: [],
  }
}

export function DashboardAppSidebar({
  persona,
  routes,
  ...props
}: {
  /**
   * The persona of the navigation, or `auto` for the application that hosts
   * every persona and derives it from the permissions of the member.
   */
  persona: DashboardPersona | "auto"
  routes: DashboardNav
} & Omit<
  ComponentProps<typeof AppSidebar>,
  | "user"
  | "switcherProjects"
  | "activeProject"
  | "onProjectChange"
  | "onAddProject"
  | "navMain"
  | "projects"
  | "onSignOut"
>) {
  const router = useRouter()
  const { session, role, roleResolved, organizations, signOut, isLoading } =
    useAuth()
  const { data: projects = [], isLoading: projectsLoading } = useProjects()
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>()

  useEffect(() => {
    const stored = window.localStorage.getItem("hse.activeProjectId")
    if (stored) {
      setActiveProjectId(stored)
    }
  }, [])

  // The persona of a member follows the workspace that its role grants, so
  // the navigation never offers the screens of another persona.
  const activePersona: DashboardPersona =
    persona === "auto" ? (workspaceForRole(role) ?? "admin") : persona

  const { navMain, projects: navProjects } = useMemo(
    () =>
      buildNav(activePersona, routes, (permissions) =>
        // Until the member role is known the navigation stays complete; the
        // route guard still decides whether a screen may be opened.
        roleResolved ? roleHasPermission(role, permissions) : true,
      ),
    [activePersona, routes, role, roleResolved],
  )

  const switcherProjects = useMemo<AppSidebarSwitcherProject[]>(() => {
    if (projects.length > 0) {
      return projects.map((project) => ({
        id: project.id,
        name: project.name,
        subtitle:
          [project.location, project.active ? "Active" : "Inactive"]
            .filter(Boolean)
            .join(" · ") || "Project",
        logo: <FolderIcon />,
      }))
    }

    const organization =
      organizations.find(
        (entry) => entry.id === session?.session.activeOrganizationId,
      ) ?? organizations[0]

    return [
      {
        name: organization?.name ?? "QAFCO HSE",
        subtitle: projectsLoading
          ? "Loading projects…"
          : "No projects assigned",
        logo: <BuildingsIcon />,
      },
    ]
  }, [projects, organizations, projectsLoading, session])

  const activeProject =
    switcherProjects.find((project) => project.id === activeProjectId) ??
    switcherProjects[0]

  const user = {
    name: session?.user.name || "Current user",
    email: session?.user.email || "Signed in",
    avatar: session?.user.image ?? undefined,
  }

  return (
    <AppSidebar
      {...props}
      user={user}
      switcherProjects={switcherProjects}
      activeProject={activeProject}
      switcherLabel="Projects"
      addProjectLabel="Manage projects"
      onProjectChange={(project) => {
        if (!project.id) return
        setActiveProjectId(project.id)
        window.localStorage.setItem("hse.activeProjectId", project.id)
      }}
      onAddProject={
        activePersona === "admin"
          ? () => router.push(routes.admin?.projects ?? "/dashboard/admin/projects")
          : undefined
      }
      navMain={navMain}
      navLabel={personaLabel[activePersona]}
      projects={navProjects}
      onOpenProfile={() => {
        const profile = routes[activePersona]?.profile
        if (profile) router.push(profile)
      }}
      onSignOut={signOut}
      signingOut={isLoading}
    />
  )
}
