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

export default async function ContractorDashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ contractorId: string }>;
}) {
  const { contractorId } = await params;

  // Every route of the tenant-aware application lives under the identifier
  // of the contractor organization.
  const navigation: DashboardNav = {
    contractor: {
      dashboard: `/${contractorId}/analytics/contractor`,
      assignedFindings: `/${contractorId}/findings`,
      queues: `/${contractorId}/queues`,
      notifications: `/${contractorId}/notifications`,
      reports: `/${contractorId}/reports`,
      profile: `/${contractorId}/profile`,
    },
  };

  return (
    <SidebarProvider>
      <DashboardAppSidebar persona="contractor" routes={navigation} />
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
