import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "edenqijtuvhesbwoqktg.supabase.co",
        pathname: "/storage/v1/object/public/gallery/**",
      },
    ],
  },
  allowedDevOrigins: ["192.168.1.5", "localhost", "127.0.0.1"],
};

export default nextConfig;
