import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@lancedb/lancedb",
    "@langchain/textsplitters",
    "@langchain/core",
    "apache-arrow",
    "mammoth",
    "pdf-parse",
  ],
};

export default nextConfig;
