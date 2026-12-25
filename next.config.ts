import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  poweredByHeader: false,
  // Két gyökérkeret van (/hu, /en), ezért a hibaoldal külön fájl.
  experimental: { globalNotFound: true },
};

export default config;
