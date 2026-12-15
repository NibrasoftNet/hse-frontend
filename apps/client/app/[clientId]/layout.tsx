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

export default async function ClientDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;

  // Every route of the tenant-aware application lives under the identifier
  // of the client organization.
  const navigation: DashboardNav = {
    client: {
      dashboard: `/${clientId}/dashboard/client`,
      findingsRegister: `/${clientId}/findings`,
      newFinding: `/${clientId}/findings/new`,
      queues: `/${clientId}/queues`,
      notifications: `/${clientId}/notifications`,
      reports: `/${clientId}/reports`,
      profile: `/${clientId}/profile`,
    },
  };

  return (
    <SidebarProvider>
      <DashboardAppSidebar persona="client" routes={navigation} />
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
