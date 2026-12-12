'use client';

import { AuthorizedRoute } from '@workspace/ui/components/authorized-route';
import { DashboardCard } from '@workspace/ui/components/dashboard-card';
import { usePermission } from '@workspace/hse/use-permissions';
import { PERMISSIONS } from '@workspace/hse/permissions';

type QueueLink = {
  href: string;
  title: string;
  description: string;
  permissions: (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
};

/**
 * The work queues of the operational workspace.
 *
 * Every queue belongs to a capability, so the index only offers the queues
 * that the member of the organization may open.
 */
const QUEUES: QueueLink[] = [
  {
    href: '/dashboard/queues/approval',
    title: 'Approval Queue',
    description: 'Findings that wait for an approval decision.',
    permissions: PERMISSIONS.approveFinding,
  },
  {
    href: '/dashboard/queues/extensions',
    title: 'Extension Requests',
    description: 'Target date requests that wait for a decision.',
    permissions: PERMISSIONS.reviewExtension,
  },
  {
    href: '/dashboard/queues/verification',
    title: 'Verification Queue',
    description: 'Contractor responses that wait for verification.',
    permissions: PERMISSIONS.verifyFinding,
  },
];

export default function QueuesPage() {
  return (
    <AuthorizedRoute
      title="Work Queues"
      description="The queues of the findings workflow, each one for a capability of your role."
      permissions={PERMISSIONS.clientWorkspace}
    >
      <div className="grid gap-4 md:grid-cols-3">
        {QUEUES.map((queue) => (
          <QueueCard key={queue.href} queue={queue} />
        ))}
      </div>
    </AuthorizedRoute>
  );
}

function QueueCard({ queue }: { queue: QueueLink }) {
  const { allowed } = usePermission(queue.permissions);

  if (!allowed) {
    return null;
  }

  return (
    <a href={queue.href} className="block">
      <DashboardCard
        title={queue.title}
        value="Queue"
        description={queue.description}
      />
    </a>
  );
}
