import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit reads its font files from disk, so it can't be bundled.
  serverExternalPackages: ["pdfkit"],
};

export default nextConfig;
