import "../../packages/ui/src/lib/firebase/env"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: [
    "@workspace/ui",
    "@workspace/hse",
    "@workspace/api-client",
  ],
}

export default nextConfig
