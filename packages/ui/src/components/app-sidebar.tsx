"use client"

import * as React from "react"

import { NavMain, type NavMainItem } from "@workspace/ui/components/nav-main"
import {
  NavProjects,
  type NavProjectItem,
} from "@workspace/ui/components/nav-projects"
import { NavUser, type NavUserData } from "@workspace/ui/components/nav-user"
import {
  ProjectSwitcher,
  type ProjectSwitcherProject,
} from "@workspace/ui/components/project-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@workspace/ui/components/sidebar"
import {
  BookOpenIcon,
  ChartPieIcon,
  CommandIcon,
  CropIcon,
  GearIcon,
  MapTrifoldIcon,
  RobotIcon,
  RowsIcon,
  TerminalIcon,
  WaveformIcon,
} from "@phosphor-icons/react"

export type AppSidebarUser = NavUserData
export type AppSidebarProject = NavProjectItem
export type AppSidebarSwitcherProject = ProjectSwitcherProject
export type AppSidebarNavItem = NavMainItem

// Demo data keeps the block usable on its own. Real applications pass their
// own navigation, projects, and user through the props below.
const defaultData: {
  user: AppSidebarUser
  switcherProjects: AppSidebarSwitcherProject[]
  navMain: AppSidebarNavItem[]
  projects: AppSidebarProject[]
} = {
  user: {
    name: "shadcn",
    email: "m@example.com",
  },
  switcherProjects: [
    {
      name: "Design Engineering",
      logo: <RowsIcon />,
      subtitle: "QAFCO",
    },
    {
      name: "Site Construction",
      logo: <WaveformIcon />,
      subtitle: "CCC",
    },
    {
      name: "Commissioning",
      logo: <CommandIcon />,
      subtitle: "QAFCO",
    },
  ],
  navMain: [
    {
      title: "Playground",
      url: "#",
      icon: <TerminalIcon />,
      isActive: true,
      items: [
        { title: "History", url: "#" },
        { title: "Starred", url: "#" },
        { title: "Settings", url: "#" },
      ],
    },
    {
      title: "Models",
      url: "#",
      icon: <RobotIcon />,
      items: [
        { title: "Genesis", url: "#" },
        { title: "Explorer", url: "#" },
        { title: "Quantum", url: "#" },
      ],
    },
    {
      title: "Documentation",
      url: "#",
      icon: <BookOpenIcon />,
      items: [
        { title: "Introduction", url: "#" },
        { title: "Get Started", url: "#" },
        { title: "Tutorials", url: "#" },
        { title: "Changelog", url: "#" },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: <GearIcon />,
      items: [
        { title: "General", url: "#" },
        { title: "Team", url: "#" },
        { title: "Billing", url: "#" },
        { title: "Limits", url: "#" },
      ],
    },
  ],
  projects: [
    {
      name: "Design Engineering",
      url: "#",
      icon: <CropIcon />,
    },
    {
      name: "Sales & Marketing",
      url: "#",
      icon: <ChartPieIcon />,
    },
    {
      name: "Travel",
      url: "#",
      icon: <MapTrifoldIcon />,
    },
  ],
}

export type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  user?: AppSidebarUser
  switcherProjects?: AppSidebarSwitcherProject[]
  activeProject?: AppSidebarSwitcherProject
  onProjectChange?: (project: AppSidebarSwitcherProject) => void
  onAddProject?: () => void
  switcherLabel?: string
  addProjectLabel?: string
  navMain?: AppSidebarNavItem[]
  navLabel?: string
  projects?: AppSidebarProject[]
  projectsLabel?: string
  onSignOut?: () => void
  signingOut?: boolean
  /** Opens the profile of the signed-in member. */
  onOpenProfile?: () => void
}

export function AppSidebar({
  user = defaultData.user,
  switcherProjects = defaultData.switcherProjects,
  activeProject,
  onProjectChange,
  onAddProject,
  switcherLabel = "Projects",
  addProjectLabel = "Add project",
  navMain = defaultData.navMain,
  navLabel = "Platform",
  projects = defaultData.projects,
  projectsLabel = "Projects",
  onSignOut,
  signingOut,
  onOpenProfile,
  ...props
}: AppSidebarProps) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <ProjectSwitcher
          projects={switcherProjects}
          activeProject={activeProject}
          onProjectChange={onProjectChange}
          onAddProject={onAddProject}
          label={switcherLabel}
          addLabel={addProjectLabel}
        />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} label={navLabel} />
        {projects.length > 0 ? (
          <NavProjects projects={projects} label={projectsLabel} />
        ) : null}
      </SidebarContent>
      <SidebarFooter>
        <NavUser
          user={user}
          onOpenProfile={onOpenProfile}
          onSignOut={onSignOut}
          signingOut={signingOut}
        />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
