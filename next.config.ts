import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  // The backend emails `<base>?token=` with English default paths; Next passes the query through.
  async redirects() {
    return [
      { source: "/reset-password", destination: "/dat-lai-mat-khau", permanent: false },
      { source: "/followup", destination: "/hoi-tham", permanent: false },
    ];
  },
};

export default nextConfig;
