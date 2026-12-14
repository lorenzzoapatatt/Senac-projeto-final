import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/sign-in/:path*", destination: "/login/:path*", permanent: false },
      {
        source: "/",
        has: [{ type: "query", key: "projeto" }],
        destination: "/projetos",
        permanent: false,
      },
      {
        source: "/",
        has: [{ type: "query", key: "novo", value: "projeto" }],
        destination: "/projetos",
        permanent: false,
      },
    ];
  },
};

export default config;
