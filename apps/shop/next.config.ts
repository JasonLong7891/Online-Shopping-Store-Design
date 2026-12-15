import type { NextConfig } from "next";
import path from "node:path";
const nextConfig: NextConfig = {
  transpilePackages: ["@store/core", "@store/db", "@store/ui"],
  output: "standalone",
  outputFileTracingRoot: path.join(process.cwd(), "../.."),
  serverExternalPackages: ["postgres"],
};
export default nextConfig;
