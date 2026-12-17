import { describe, expect, it } from "vitest"
import { config as clientProxyConfig } from "../../client/proxy"
import { config as contractorProxyConfig } from "../../contractor/proxy"

describe("tenant-scoped app proxy matchers", () => {
  it("covers client dashboard and tenant workspace routes", () => {
    expect(clientProxyConfig.matcher).toEqual(
      expect.arrayContaining([
        "/:clientId/dashboard/:path*",
        "/:clientId/findings/:path*",
        "/:clientId/notifications/:path*",
        "/:clientId/queues/:path*",
        "/:clientId/profile/:path*",
      ])
    )
  })

  it("covers contractor analytics and tenant workspace routes", () => {
    expect(contractorProxyConfig.matcher).toEqual(
      expect.arrayContaining([
        "/:contractorId/analytics/:path*",
        "/:contractorId/findings/:path*",
        "/:contractorId/notifications/:path*",
        "/:contractorId/queues/:path*",
        "/:contractorId/profile/:path*",
      ])
    )
  })
})
