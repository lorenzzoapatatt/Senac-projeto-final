import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [{ source: "/sign-in/:path*", destination: "/login/:path*", permanent: false }];
  },
};

export default config;
