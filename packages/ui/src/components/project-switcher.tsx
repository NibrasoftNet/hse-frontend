"use client"

import * as React from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar"
import {
  CaretUpDownIcon,
  CheckIcon,
  FolderIcon,
  PlusIcon,
} from "@phosphor-icons/react"

export type ProjectSwitcherProject = {
  id?: string
  name: string
  subtitle?: string
  logo?: React.ReactNode
}

export function ProjectSwitcher({
  projects,
  activeProject: activeProjectProp,
  onProjectChange,
  onAddProject,
  label = "Projects",
  addLabel = "Add project",
}: {
  projects: ProjectSwitcherProject[]
  activeProject?: ProjectSwitcherProject
  onProjectChange?: (project: ProjectSwitcherProject) => void
  onAddProject?: () => void
  label?: string
  addLabel?: string
}) {
  const { isMobile } = useSidebar()
  const [selectedProject, setSelectedProject] = React.useState<
    ProjectSwitcherProject | undefined
  >(undefined)
  const activeProject = activeProjectProp ?? selectedProject ?? projects[0]

  if (!activeProject) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" disabled>
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
              <FolderIcon />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">No projects</span>
              <span className="truncate text-xs">
                Ask an administrator for access
              </span>
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  const selectProject = (project: ProjectSwitcherProject) => {
    setSelectedProject(project)
    onProjectChange?.(project)
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
              />
            }
          >
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
              {activeProject.logo ?? <FolderIcon />}
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{activeProject.name}</span>
              {activeProject.subtitle ? (
                <span className="truncate text-xs">
                  {activeProject.subtitle}
                </span>
              ) : null}
            </div>
            <CaretUpDownIcon className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-fit"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-muted-foreground text-xs">
                {label}
              </DropdownMenuLabel>
              {projects.map((project) => (
                <DropdownMenuItem
                  key={project.id ?? project.name}
                  onClick={() => selectProject(project)}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-md border">
                    {project.logo ?? <FolderIcon />}
                  </div>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate">{project.name}</span>
                    {project.subtitle ? (
                      <span className="text-muted-foreground truncate text-xs">
                        {project.subtitle}
                      </span>
                    ) : null}
                  </div>
                  {project.id === activeProject.id ? (
                    <CheckIcon className="ml-auto size-4" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            {onAddProject ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem className="gap-2 p-2" onClick={onAddProject}>
                    <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                      <PlusIcon className="size-4" />
                    </div>
                    <div className="text-muted-foreground font-medium">
                      {addLabel}
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
