import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Your own tunnel host (e.g. abc-123.ngrok-free.dev), set via .env
  allowedDevOrigins: process.env.DEV_TUNNEL_HOST ? [process.env.DEV_TUNNEL_HOST] : [],
};

export default nextConfig;
