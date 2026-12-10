import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Server build (the chat API routes need a Node server, so never `output: "export"`).
  // CI builds into a temp dir and swaps it in only on success (see deploy.yml).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "fastly.picsum.photos" },
      { protocol: "https", hostname: "i.pravatar.cc" },
    ],
  },
};

export default nextConfig;
