import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright-core", "@sparticuz/chromium", "unpdf"],
  outputFileTracingIncludes: { "/api/monitor-render": ["./node_modules/@sparticuz/chromium/bin/**"] },
};

export default nextConfig;
