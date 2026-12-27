import type { NextConfig } from "next"

/** Set only when building for GitHub Pages, where the site lives in /bridge-days. */
const pagesPath = process.env.PAGES_BASE_PATH

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  env: { NEXT_PUBLIC_BASE_PATH: pagesPath ?? "" },
  ...(pagesPath !== undefined && { output: "export", basePath: pagesPath }),
}

export default nextConfig
