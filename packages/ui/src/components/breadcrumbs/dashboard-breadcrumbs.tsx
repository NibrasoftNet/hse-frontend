'use client';

import { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '../breadcrumb';

const LABELS: Record<string, string> = {
  admin: 'Admin',
  analytics: 'Analytics',
  approval: 'Approval',
  client: 'Client',
  contractor: 'Contractor',
  dashboard: 'Dashboard',
  extensions: 'Extensions',
  findings: 'Findings',
  invitation: 'Invitations',
  new: 'New',
  queues: 'Queues',
  verification: 'Verification',
};

const RESERVED_SEGMENTS = new Set([
  'accept-invitation',
  'auth',
  'dashboard',
  'findings',
  'queues',
  'sign-in',
  'sign-up',
]);

function humanize(segment: string) {
  return segment
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function DashboardBreadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];
  const isTenantRoute = Boolean(
    firstSegment && !RESERVED_SEGMENTS.has(firstSegment),
  );
  const homeHref = isTenantRoute ? `/${firstSegment}` : '/dashboard';

  const crumbs = segments.map((segment, index) => ({
    href: `/${segments.slice(0, index + 1).join('/')}`,
    label:
      index === 0 && isTenantRoute
        ? 'Workspace'
        : (LABELS[segment] ?? humanize(segment)),
  }));

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          <BreadcrumbLink href={homeHref}>QAFCO HSE</BreadcrumbLink>
        </BreadcrumbItem>
        {crumbs.map((crumb, index) => (
          <Fragment key={crumb.href}>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              {index === crumbs.length - 1 ? (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              ) : (
                <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
