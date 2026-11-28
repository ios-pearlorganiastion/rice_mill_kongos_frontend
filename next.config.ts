import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: ["lucide-react", "@fontsource-variable/inter", "axios"],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;