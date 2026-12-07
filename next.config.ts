import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Pin the tracing/workspace root to this project so a stray parent lockfile
  // (e.g. C:\Users\rkdbc\package-lock.json) can't hijack the build root.
  outputFileTracingRoot: path.join(__dirname),
  // Prisma Client and server-only modules must not be bundled by the client compiler.
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
  experimental: {
    serverActions: { bodySizeLimit: "1mb" },
  },
};

export default nextConfig;
