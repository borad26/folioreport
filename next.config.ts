import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Allow client logos served from Supabase Storage public buckets.
    // Currently logos render via plain <img>, so this only takes effect if a
    // component switches to next/image — kept here for that forward path.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
