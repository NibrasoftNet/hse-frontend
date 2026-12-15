import React from 'react';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@workspace/ui/components/sidebar';
import { Separator } from '@workspace/ui/components/separator';
import DashboardBreadcrumbs from '@workspace/ui/components/breadcrumbs/dashboard-breadcrumbs';
import {
  DashboardAppSidebar,
  type DashboardNav,
} from '@workspace/ui/components/dashboard-app-sidebar';

/**
 * The navigation of the Super Admin application.
 *
 * The application hosts the three personas of the platform, so every persona
 * declares the routes of the screens it offers.
 */
const NAVIGATION: DashboardNav = {
  admin: {
    dashboard: '/dashboard/admin',
    organizations: '/dashboard/admin/organizations',
    projects: '/dashboard/admin/projects',
    areas: '/dashboard/admin/areas',
    projectPhases: '/dashboard/admin/project-phases',
    users: '/dashboard/admin/users',
    categories: '/dashboard/admin/categories',
    invitations: '/dashboard/admin/invitations',
    reports: '/dashboard/reports',
    profile: '/dashboard/profile',
  },
  client: {
    dashboard: '/dashboard/client',
    findingsRegister: '/dashboard/findings',
    newFinding: '/dashboard/findings/new',
    queues: '/dashboard/queues',
    reports: '/dashboard/reports',
    profile: '/dashboard/profile',
  },
  contractor: {
    dashboard: '/dashboard/contractor',
    queues: '/dashboard/queues/contractor',
    reports: '/dashboard/reports',
    profile: '/dashboard/profile',
  },
};

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <DashboardAppSidebar persona="auto" routes={NAVIGATION} />
      <SidebarInset>
        <header className="bg-background/80 sticky top-0 z-30 flex h-16 w-full shrink-0 items-center gap-2 border-b px-6 backdrop-blur-md transition-all duration-300">
          <SidebarTrigger className="-ml-1 transition-colors hover:bg-accent/50" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <DashboardBreadcrumbs />
        </header>
        <main className="flex flex-1 flex-col gap-6 p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
