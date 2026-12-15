"use client"

import { AuthorizedRoute } from "@workspace/ui/components/authorized-route"
import { FindingsReports } from "@workspace/ui/components/reports/findings-reports"
import { PERMISSIONS } from "@workspace/hse/permissions"

export default function ReportsPage() {
  return (
    <AuthorizedRoute title="Reports" permissions={PERMISSIONS.anyWorkspace}>
      <FindingsReports />
    </AuthorizedRoute>
  )
}
