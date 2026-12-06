import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The home address goes straight to the demo store at the edge, with no intermediate page.
  async redirects() {
    return [{ source: "/", destination: "/s/maren", permanent: false }];
  },
};

export default nextConfig;
